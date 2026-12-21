import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SecureCheckoutForm } from "@/components/secure-checkout-form";
import { isStripePaymentsEnabled } from "@/lib/payments/stripe";

export const instant = false;
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const supabase = await createClient();
  const { data: methods, error } = await supabase
    .from("ShippingMethod")
    .select("id,name,description,price")
    .eq("active", true)
    .order("name");
  if (error) throw new Error(`Could not load shipping options: ${error.message}`);

  const paymentEnabled = isStripePaymentsEnabled();

  return (
    <>
      <section className="page-hero compact-hero">
        <div className="wrap">
          <span className="eyebrow light-eyebrow">{paymentEnabled ? "SECURE CHECKOUT" : "PLACE AN ORDER"}</span>
          <h1>Confirm your order.</h1>
          <p>
            {paymentEnabled
              ? "We verify price, inventory, and shipping before sending you to payment."
              : "Submit your wholesale order now. Payment is not collected at this time."}
          </p>
        </div>
      </section>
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
        <aside className="checkout-aside">
          <span className="eyebrow">{paymentEnabled ? "ORDER SECURITY" : "ORDER DETAILS"}</span>
          <h2>{paymentEnabled ? "Server verified" : "Payment later"}</h2>
          <p>
            {paymentEnabled
              ? "Prices, inventory, tax, and shipping are rechecked on the server before payment."
              : "Your order is saved as pending. We’ll confirm shipping and payment arrangements separately."}
          </p>
          <p>Only products with verified prices and inventory can be ordered.</p>
        </aside>
      </section>
    </>
  );
}
