import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { isProductReviewSchemaMissing, reviewEligibleOrderStatuses } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";
import { allowRequest } from "@/lib/rate-limit";

const reviewSchema = z.object({
  productId: z.string().min(1).max(128),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "This request could not be completed." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "This request could not be completed." }, { status: 403 });
    }
  }

  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to leave a review." }, { status: 401 });
  }
  if (!await allowRequest(`review:${session.user.id}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You’ve reached the review limit. Please try again later." }, { status: 429 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your review and try again." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: product, error: productError } = await supabase
    .from("Product")
    .select("id")
    .eq("id", parsed.data.productId)
    .eq("active", true)
    .maybeSingle();
  if (productError) {
    console.error("Could not check review product", productError.message);
    return NextResponse.json({ error: "We couldn’t submit your review. Please try again." }, { status: 503 });
  }
  if (!product) {
    return NextResponse.json({ error: "That product is no longer available for review." }, { status: 404 });
  }

  const { data: orders, error: ordersError } = await supabase
    .from("Order")
    .select("id")
    .eq("userId", session.user.id)
    .in("status", [...reviewEligibleOrderStatuses]);
  if (ordersError) {
    console.error("Could not check review order history", ordersError.message);
    return NextResponse.json({ error: "We couldn’t verify your order history. Please try again." }, { status: 503 });
  }
  if (!orders?.length) {
    return NextResponse.json({ error: "Only products from confirmed orders can be reviewed." }, { status: 403 });
  }

  const { data: purchasedItem, error: purchaseError } = await supabase
    .from("OrderItem")
    .select("id")
    .eq("productId", product.id)
    .in("orderId", orders.map((order) => order.id))
    .limit(1)
    .maybeSingle();
  if (purchaseError) {
    console.error("Could not verify product purchase for review", purchaseError.message);
    return NextResponse.json({ error: "We couldn’t verify your order history. Please try again." }, { status: 503 });
  }
  if (!purchasedItem) {
    return NextResponse.json({ error: "You can review products from your confirmed orders only." }, { status: 403 });
  }

  const now = new Date().toISOString();
  const { data: review, error } = await supabase
    .from("ProductReview")
    .insert({
      id: randomUUID(),
      productId: parsed.data.productId,
      userId: session.user.id,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    })
    .select("id,status,createdAt")
    .single();

  if (error?.code === "23505") {
    return NextResponse.json({ error: "You’ve already reviewed this product." }, { status: 409 });
  }
  if (isProductReviewSchemaMissing(error)) {
    console.error("Could not save product review because its database table is missing.", error?.message);
    return NextResponse.json(
      { error: "Reviews are being set up right now. Please try again later." },
      { status: 503 },
    );
  }
  if (error) {
    console.error("Could not save product review", error.message);
    return NextResponse.json({ error: "We couldn’t submit your review. Please try again." }, { status: 503 });
  }

  return NextResponse.json({
    review,
    message: "Thanks for sharing your feedback. It will appear on the product page after approval.",
  }, { status: 201 });
}
