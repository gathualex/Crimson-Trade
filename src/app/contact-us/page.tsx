import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { auth } from "@/auth";
import { InquiryForm } from "@/components/inquiry-form";
import { getPublicSiteSettings } from "@/lib/site-settings";

export const instant = false;

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; cart?: string }>;
}) {
  const [query, settings, session] = await Promise.all([searchParams, getPublicSiteSettings(), auth()]);
  const selection = new URLSearchParams();
  if (query.product) selection.set("product", query.product);
  if (query.cart) selection.set("cart", query.cart);
  const selectionQuery = selection.toString();
  const returnTo = `/contact-us${selectionQuery ? `?${selectionQuery}` : ""}`;
  const accountNext = encodeURIComponent(returnTo);

  return (
    <>
      <section className="page-hero contact-page-hero">
        <div className="wrap">
          <span className="eyebrow light-eyebrow">WHOLESALE SUPPORT</span>
          <h1>Let’s discuss your order</h1>
          <p>Select a product or category and tell us what you need. We will follow up with availability, wholesale pricing, and shipping information.</p>
          <div className="contact-support-points">
            <span>Product-specific inquiries</span>
            <span>Availability and price guidance</span>
            <span>Freight and case-pack support</span>
          </div>
        </div>
      </section>
      <section className="wrap contact-page-content">
        {session ? (
          <InquiryForm
            product={query.product}
            cart={query.cart}
            user={{ name: session.user.name, email: session.user.email }}
            whatsappNumber={settings.whatsappNumber}
            whatsappMessage={settings.whatsappMessage}
          />
        ) : (
          <div className="contact-account-gate">
            <LockKeyhole className="contact-account-gate-icon" aria-hidden="true" />
            <div>
              <span className="eyebrow">ACCOUNT REQUIRED</span>
              <h2>Sign in before sending an inquiry</h2>
              <p>Create a customer account or sign in. Your inquiry will be saved to your account.</p>
              {query.product || query.cart ? (
                <p className="contact-account-selection"><b>Your selection:</b> {query.product || query.cart}</p>
              ) : null}
              <div className="contact-account-actions">
                <Link className="button button-primary" href={`/my-account/register?next=${accountNext}`}>
                  Create account <ArrowRight size={16} />
                </Link>
                <Link className="button button-outline" href={`/my-account?next=${accountNext}`}>
                  Sign in
                </Link>
              </div>
              <small>You’ll return to your inquiry after signing in.</small>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
