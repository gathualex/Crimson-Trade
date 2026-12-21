import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { z } from "zod";
import { auth } from "@/auth";
import { calculateOrderTotals } from "@/lib/commerce";
import { allowRequest } from "@/lib/rate-limit";
import { isStripePaymentsEnabled, stripeClient } from "@/lib/payments/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

const addressSchema = z.object({
  name: z.string().min(2).max(160),
  company: z.string().max(160).optional(),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2).max(120),
  region: z.string().max(120).optional(),
  postalCode: z.string().min(2).max(20),
  country: z.string().length(2).transform((value) => value.toUpperCase()),
  phone: z.string().max(30).optional(),
});

const checkoutSchema = z.object({
  email: z.email(),
  items: z.array(z.object({
    slug: z.string().min(1),
    quantity: z.number().int().min(1).max(500),
  })).min(1).max(30).refine((items) => new Set(items.map((item) => item.slug)).size === items.length),
  billingAddress: addressSchema,
  shippingAddress: addressSchema,
  shippingMethodId: z.string().uuid().optional(),
  deliveryInstructions: z.string().max(2000).optional(),
});

type CheckoutProduct = {
  id: string;
  slug: string;
  name: string;
  lotNumber: string;
  price: number | string | null;
  verifiedInventory: boolean;
  restrictedCountries: string[];
  Inventory: { quantity: number; reserved: number }[];
};

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
  if (!await allowRequest(`checkout:${ip}`, 8, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many checkout attempts. Please try again later." }, { status: 429 });
  }

  const stripePaymentsEnabled = isStripePaymentsEnabled();
  const stripe = stripePaymentsEnabled ? stripeClient() : undefined;
  if (stripePaymentsEnabled && !stripe) {
    return NextResponse.json({ error: "Online payment is enabled but not fully configured." }, { status: 503 });
  }
  if (stripe && !process.env.NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json({ error: "The production site URL is not configured." }, { status: 503 });
  }
  if (!process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: "Secure checkout requires a server-side Supabase secret key." }, { status: 503 });
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Review the order details and try again." }, { status: 400 });

  const session = await auth();
  const { items, billingAddress, shippingAddress, shippingMethodId, deliveryInstructions } = parsed.data;
  const email = session?.user.email || parsed.data.email.toLowerCase();
  const supabase = createAdminClient();

  const [settingsResult, productsResult] = await Promise.all([
    supabase.from("WebsiteSettings").select("currency,taxRate").eq("id", "default").maybeSingle(),
    supabase.from("Product").select("id,slug,name,lotNumber,price,verifiedInventory,restrictedCountries").in("slug", items.map((item) => item.slug)).eq("active", true).eq("salesEnabled", true),
  ]);
  const shippingResult = shippingMethodId
    ? await supabase.from("ShippingMethod").select("id,name,price,active").eq("id", shippingMethodId).eq("active", true).maybeSingle()
    : { data: null, error: null };
  if (settingsResult.error || shippingResult.error || productsResult.error) {
    console.error("Could not load checkout data", settingsResult.error?.message, shippingResult.error?.message, productsResult.error?.message);
    return NextResponse.json({ error: "Checkout is temporarily unavailable." }, { status: 503 });
  }

  const settings = settingsResult.data;
  const shippingMethod = shippingResult.data;
  const products = productsResult.data as CheckoutProduct[];
  if (stripe && !shippingMethodId) {
    return NextResponse.json({ error: "Select a shipping method with a confirmed price before online payment." }, { status: 400 });
  }
  if (shippingMethodId && !shippingMethod) {
    return NextResponse.json({ error: "The selected shipping method is unavailable." }, { status: 400 });
  }
  if (stripe && shippingMethod?.price === null) {
    return NextResponse.json({ error: "The selected shipping method requires a confirmed freight quote." }, { status: 400 });
  }
  if (products.length !== items.length) {
    return NextResponse.json({ error: "One or more selected products are unavailable for online purchase." }, { status: 409 });
  }
  if (products.some((product) => product.restrictedCountries.includes(shippingAddress.country))) {
    return NextResponse.json({ error: "A selected product cannot be sold to the shipping destination." }, { status: 403 });
  }

  const { data: inventory, error: inventoryError } = await supabase
    .from("Inventory")
    .select("productId,quantity,reserved")
    .in("productId", products.map((product) => product.id));
  if (inventoryError) {
    console.error("Could not load checkout inventory", inventoryError.message);
    return NextResponse.json({ error: "Checkout is temporarily unavailable." }, { status: 503 });
  }
  const inventoryByProduct = new Map(inventory.map((record) => [record.productId, record]));
  const lines = items.map((item) => {
    const product = products.find((candidate) => candidate.slug === item.slug)!;
    const stock = inventoryByProduct.get(product.id);
    const unitPriceCents = product.price === null ? null : Math.round(Number(product.price) * 100);
    return {
      item,
      product,
      unitPriceCents,
      availableQuantity: (stock?.quantity ?? 0) - (stock?.reserved ?? 0),
    };
  });

  let totals: ReturnType<typeof calculateOrderTotals>;
  try {
    totals = calculateOrderTotals(
      lines.map((line) => ({
        unitPriceCents: line.unitPriceCents,
        quantity: line.item.quantity,
        verifiedInventory: line.product.verifiedInventory,
        availableQuantity: line.availableQuantity,
      })),
      Number(settings?.taxRate ?? 0),
      shippingMethod?.price === null || !shippingMethod
        ? 0
        : Math.round(Number(shippingMethod.price) * 100),
    );
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Order details are invalid." }, { status: 400 });
  }

  const currency = settings?.currency || process.env.DEFAULT_CURRENCY || "USD";
  const orderId = randomUUID();
  const orderNumber = `CT-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;
  const orderPayload = {
    id: orderId,
    orderNumber,
    userId: session?.user.id ?? null,
    currency,
    subtotal: totals.subtotalCents / 100,
    tax: totals.taxCents / 100,
    shipping: totals.shippingCents / 100,
    total: totals.totalCents / 100,
    billingAddress,
    shippingAddress,
    deliveryInstructions: deliveryInstructions ?? null,
    items: lines.map((line) => ({
      id: randomUUID(),
      productId: line.product.id,
      productName: line.product.name,
      lotNumber: line.product.lotNumber,
      unitPrice: line.unitPriceCents! / 100,
      quantity: line.item.quantity,
      lineTotal: line.unitPriceCents! * line.item.quantity / 100,
    })),
    payment: {
      id: randomUUID(),
      amount: totals.totalCents / 100,
      currency,
      provider: stripe ? "stripe" : "manual",
    },
  };

  const { error: orderError } = await supabase.rpc(
    stripe ? "create_checkout_order" : "create_manual_order",
    { p_order: orderPayload },
  );
  if (orderError) {
    console.error("Could not reserve checkout inventory", orderError.message);
    return NextResponse.json({ error: "The selected inventory is no longer available. Review your cart and try again." }, { status: 409 });
  }

  if (!stripe) {
    return NextResponse.json({ orderNumber, placed: true, paymentPending: true }, { status: 201 });
  }

  let checkoutSession: Stripe.Checkout.Session | null = null;
  try {
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = lines.map((line) => ({
      quantity: line.item.quantity,
      price_data: {
        currency: currency.toLowerCase(),
        unit_amount: line.unitPriceCents!,
        product_data: { name: `${line.product.name} · ${line.product.lotNumber}` },
      },
    }));
    if (totals.shippingCents > 0 && shippingMethod) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: totals.shippingCents,
          product_data: { name: `Shipping · ${shippingMethod.name}` },
        },
      });
    }
    if (totals.taxCents > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: totals.taxCents,
          product_data: { name: "Tax" },
        },
      });
    }

    checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      line_items: lineItems,
      client_reference_id: orderId,
      metadata: { orderId },
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/cart?checkout=cancelled`,
    });
    if (!checkoutSession.url) throw new Error("Payment provider did not return a checkout URL.");

    const { error: paymentError } = await supabase
      .from("Payment")
      .update({ providerReference: checkoutSession.id })
      .eq("orderId", orderId)
      .eq("provider", "stripe");
    if (paymentError) throw new Error(`Could not save the payment session: ${paymentError.message}`);

    return NextResponse.json({ url: checkoutSession.url, orderNumber }, { status: 201 });
  } catch (error) {
    const { error: cancelError } = await supabase.rpc("reconcile_stripe_order", {
      p_order_id: orderId,
      p_checkout_session_id: checkoutSession?.id ?? "",
      p_paid: false,
    });
    if (cancelError) console.error("Could not release reserved inventory after checkout failure", cancelError.message);
    console.error("Could not create Stripe checkout session", error);
    return NextResponse.json({ error: "Unable to start secure checkout. Please try again." }, { status: 502 });
  }
}
