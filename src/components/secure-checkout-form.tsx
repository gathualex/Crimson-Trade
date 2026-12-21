"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import { setCart, useCart } from "@/lib/cart-store";

const schema = z.object({
  email: z.email("Enter a valid email."),
  name: z.string().min(2, "Enter your name."),
  company: z.string().optional(),
  phone: z.string().optional(),
  billingLine1: z.string().min(3),
  billingLine2: z.string().optional(),
  billingCity: z.string().min(2),
  billingRegion: z.string().optional(),
  billingPostalCode: z.string().min(2),
  billingCountry: z.string().length(2),
  sameAsBilling: z.boolean(),
  shippingName: z.string().optional(),
  shippingLine1: z.string().optional(),
  shippingLine2: z.string().optional(),
  shippingCity: z.string().optional(),
  shippingRegion: z.string().optional(),
  shippingPostalCode: z.string().optional(),
  shippingCountry: z.string().optional(),
  shippingMethodId: z.string().uuid().or(z.literal("")).optional(),
  deliveryInstructions: z.string().max(2000).optional(),
}).superRefine((values, context) => {
  if (values.sameAsBilling) return;
  for (const [field, value] of [
    ["shippingLine1", values.shippingLine1],
    ["shippingCity", values.shippingCity],
    ["shippingPostalCode", values.shippingPostalCode],
  ] as const) {
    if (!value?.trim()) context.addIssue({ code: "custom", path: [field], message: "This field is required." });
  }
  if (!values.shippingCountry || !/^[a-z]{2}$/i.test(values.shippingCountry)) {
    context.addIssue({ code: "custom", path: ["shippingCountry"], message: "Enter a two-letter country code." });
  }
});

type FormValues = z.input<typeof schema>;
type Method = { id: string; name: string; description: string; price: number | null };

export function SecureCheckoutForm({
  methods,
  paymentEnabled,
}: {
  methods: Method[];
  paymentEnabled: boolean;
}) {
  const cart = useCart();
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [placedOrder, setPlacedOrder] = useState("");
  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { sameAsBilling: true, shippingMethodId: "" },
  });
  const same = watch("sameAsBilling");
  const pricedMethods = methods.filter((method) => method.price !== null);

  async function submit(values: FormValues) {
    if (!cart.length) {
      setNotice("Your cart is empty.");
      return;
    }

    setBusy(true);
    setNotice("");
    const billingAddress = {
      name: values.name,
      company: values.company,
      line1: values.billingLine1,
      line2: values.billingLine2,
      city: values.billingCity,
      region: values.billingRegion,
      postalCode: values.billingPostalCode,
      country: values.billingCountry.toUpperCase(),
      phone: values.phone,
    };
    const shippingAddress = values.sameAsBilling
      ? billingAddress
      : {
        name: values.shippingName || values.name,
        company: values.company,
        line1: values.shippingLine1 || "",
        line2: values.shippingLine2,
        city: values.shippingCity || "",
        region: values.shippingRegion,
        postalCode: values.shippingPostalCode || "",
        country: (values.shippingCountry || "").toUpperCase(),
        phone: values.phone,
      };

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          items: cart,
          billingAddress,
          shippingAddress,
          shippingMethodId: values.shippingMethodId || undefined,
          deliveryInstructions: values.deliveryInstructions,
        }),
      });
      const result = await response.json() as { url?: string; orderNumber?: string; placed?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to submit your order.");

      if (result.url) {
        router.push(result.url);
        return;
      }
      if (!result.placed || !result.orderNumber) throw new Error("We couldn’t confirm your order. Please try again.");

      setCart([]);
      setPlacedOrder(result.orderNumber);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to submit your order.");
    } finally {
      setBusy(false);
    }
  }

  if (placedOrder) {
    return (
      <div className="checkout-success">
        <ShieldCheck aria-hidden="true" />
        <span className="eyebrow">ORDER RECEIVED</span>
        <h1>Your order request is recorded.</h1>
        <p>Order number: <strong>{placedOrder}</strong></p>
        <p>No payment was collected. Our team will confirm shipping details and next steps with you.</p>
        <Link className="button button-primary" href="/shop">Continue shopping <ArrowRight size={16} /></Link>
      </div>
    );
  }

  if (!cart.length) {
    return (
      <div className="checkout-empty">
        <ShoppingBag className="checkout-empty-icon" aria-hidden="true" />
        <span className="eyebrow">NOTHING TO CHECK OUT</span>
        <h2>Your cart is empty</h2>
        <p>Add a wholesale lot to your cart, then return here to place your order.</p>
        <Link className="button button-primary" href="/shop">Browse wholesale lots <ArrowRight size={16} /></Link>
      </div>
    );
  }

  if (paymentEnabled && !pricedMethods.length) {
    return (
      <div className="checkout-disabled">
        <ShieldCheck aria-hidden="true" />
        <h2>Checkout needs a confirmed shipping option.</h2>
        <p>Online payment requires a priced shipping method. Request a quote while shipping options are configured.</p>
        <Link className="button button-primary" href="/contact-us">Request a wholesale quote <ArrowRight size={16} /></Link>
      </div>
    );
  }

  return (
    <form className="secure-checkout" onSubmit={handleSubmit(submit)}>
      <section className="checkout-form-section">
        <div className="checkout-section-heading">
          <span>01</span>
          <div><h2>Contact details</h2><p>Where should we send your order updates?</p></div>
        </div>
        <div className="form-grid">
          <label>Email for order updates<input type="email" autoComplete="email" {...register("email")} />{errors.email && <small>{errors.email.message}</small>}</label>
          <label>Phone<input {...register("phone")} /></label>
        </div>
      </section>
      <section className="checkout-form-section">
        <div className="checkout-section-heading">
          <span>02</span>
          <div><h2>Billing and shipping address</h2><p>Enter the address where your order should be delivered.</p></div>
        </div>
        <div className="form-grid">
          <label>Name<input {...register("name")} />{errors.name && <small>{errors.name.message}</small>}</label>
          <label>Company<input {...register("company")} /></label>
          <label className="span-two">Address line 1<input {...register("billingLine1")} />{errors.billingLine1 && <small>Enter a billing address.</small>}</label>
          <label className="span-two">Address line 2<input {...register("billingLine2")} /></label>
          <label>City<input {...register("billingCity")} /></label>
          <label>State / region<input {...register("billingRegion")} /></label>
          <label>Postal code<input {...register("billingPostalCode")} /></label>
          <label>Country code<input maxLength={2} placeholder="US" {...register("billingCountry")} /></label>
        </div>
        <label className="consent same-address"><input type="checkbox" {...register("sameAsBilling")} /> Shipping address is the same as billing</label>
        {!same && (
          <>
            <h3 className="checkout-shipping-heading">Shipping address</h3>
            <div className="form-grid">
              <label>Name<input {...register("shippingName")} /></label>
              <label className="span-two">Address line 1<input {...register("shippingLine1")} />{errors.shippingLine1 && <small>{errors.shippingLine1.message}</small>}</label>
              <label className="span-two">Address line 2<input {...register("shippingLine2")} /></label>
              <label>City<input {...register("shippingCity")} />{errors.shippingCity && <small>{errors.shippingCity.message}</small>}</label>
              <label>State / region<input {...register("shippingRegion")} /></label>
              <label>Postal code<input {...register("shippingPostalCode")} />{errors.shippingPostalCode && <small>{errors.shippingPostalCode.message}</small>}</label>
              <label>Country code<input maxLength={2} placeholder="US" {...register("shippingCountry")} />{errors.shippingCountry && <small>{errors.shippingCountry.message}</small>}</label>
            </div>
          </>
        )}
      </section>
      <section className="checkout-form-section">
        <div className="checkout-section-heading">
          <span>03</span>
          <div><h2>Delivery preferences</h2><p>Choose an available method or ask us to confirm a shipping quote.</p></div>
        </div>
        <label>
          Shipping method
          <select {...register("shippingMethodId")} required={paymentEnabled}>
            <option value="">{paymentEnabled ? "Choose a confirmed method" : "Shipping quote to be confirmed"}</option>
            {methods.map((method) => (
              <option key={method.id} value={method.id} disabled={paymentEnabled && method.price === null}>
                {method.name}{method.price === null ? " · Quote required" : ` · ${method.price.toFixed(2)}`}
              </option>
            ))}
          </select>
          {errors.shippingMethodId && <small>{errors.shippingMethodId.message}</small>}
        </label>
        <label className="checkout-instructions">Delivery instructions<textarea rows={3} {...register("deliveryInstructions")} /></label>
      </section>
      <div className="checkout-confirm">
        <ShieldCheck size={18} />
        <span>
          {paymentEnabled
            ? "Prices, inventory, tax, and shipping are rechecked before secure payment."
            : "This submits a pending order. No payment is collected now; shipping and next steps will be confirmed separately."}
        </span>
      </div>
      <button className="button button-primary" disabled={busy}>
        {busy ? "Submitting order…" : paymentEnabled ? "Continue to secure payment" : "Place order"} <ArrowRight size={16} />
      </button>
      {notice && <div className="form-notice" role="alert">{notice}</div>}
    </form>
  );
}
