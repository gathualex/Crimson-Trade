import Stripe from "stripe";

export function isStripePaymentsEnabled() {
  return process.env.PAYMENT_PROCESSING_ENABLED === "true";
}

export function stripeClient(): Stripe | undefined {
  if (process.env.PAYMENT_PROVIDER !== "stripe" || !process.env.PAYMENT_SECRET_KEY) return undefined;
  return new Stripe(process.env.PAYMENT_SECRET_KEY);
}
