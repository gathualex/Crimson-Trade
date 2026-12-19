import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripeClient } from "@/lib/payments/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !secret || !signature) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
  if (!process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: "Payment reconciliation requires a server-side Supabase secret key." }, { status: 503 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const isPaid = event.type === "checkout.session.async_payment_succeeded"
    || (event.type === "checkout.session.completed"
      && (event.data.object as Stripe.Checkout.Session).payment_status === "paid");
  const isFailed = event.type === "checkout.session.async_payment_failed"
    || event.type === "checkout.session.expired";
  if (!isPaid && !isFailed) return NextResponse.json({ received: true });

  const checkoutSession = event.data.object as Stripe.Checkout.Session;
  const orderId = checkoutSession.metadata?.orderId;
  if (!orderId) return NextResponse.json({ received: true });

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.rpc("reconcile_stripe_order", {
      p_order_id: orderId,
      p_checkout_session_id: checkoutSession.id,
      p_paid: isPaid,
    });
    if (error) {
      console.error("Could not reconcile Stripe payment event", error.message);
      return NextResponse.json({ error: "Could not reconcile payment event." }, { status: 500 });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Supabase payment reconciliation failed", error);
    return NextResponse.json({ error: "Could not reconcile payment event." }, { status: 500 });
  }
}
