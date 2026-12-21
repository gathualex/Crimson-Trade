import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SecureCheckoutForm } from "@/components/secure-checkout-form";
import { isStripePaymentsEnabled } from "@/lib/payments/stripe";
import { CheckoutOrderSummary } from "@/components/checkout-order-summary";
import { getStoreProducts } from "@/lib/store-catalog";

export const instant = false;
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const supabase = await createClient();
  const [shippingResult, products] = await Promise.all([
    supabase
      .from("ShippingMethod")
      .select("id,name,description,price")
      .eq("active", true)
      .order("name"),
    getStoreProducts(),
  ]);
  const { data: methods, error } = shippingResult;
  if (error) throw new Error(`Could not load shipping options: ${error.message}`);

  const paymentEnabled = isStripePaymentsEnabled();

  return (
    <>
      <section className="page-hero compact-hero">
        <div className="wrap">
          <span className="eyebrow light-eyebrow">{paymentEnabled ? "SECURE CHECKOUT" : "PLACE AN ORDER"}</span>
          <h1>Complete your order.</h1>
          <p>
            {paymentEnabled
              ? "We verify price, inventory, and shipping before sending you to payment."
              : "Submit your wholesale order now. Payment is not collected at this time."}
          </p>
        </div>
      </section>
      <nav className="wrap checkout-progress" aria-label="Order progress">
        <ol>
          <li className="checkout-progress-complete"><span>✓</span><b>Cart</b></li>
          <li className="checkout-progress-current" aria-current="step"><span>02</span><b>Details & delivery</b></li>
          <li><span>03</span><b>Place order</b></li>
        </ol>
      </nav>
      <section className="wrap checkout-page">
        <div className="checkout-main">
          <SecureCheckoutForm
            methods={methods.map((method) => ({
              id: method.id,
              name: method.name,
              description: method.description,
              price: method.price === null ? null : Number(method.price),
            }))}
            paymentEnabled={paymentEnabled}
          />
        </div>
        <CheckoutOrderSummary paymentEnabled={paymentEnabled} products={products} />
      </section>
    </>
  );
}
