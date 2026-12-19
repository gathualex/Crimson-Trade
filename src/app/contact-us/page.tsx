import { InquiryForm } from "@/components/inquiry-form";
import { getPublicSiteSettings } from "@/lib/site-settings";

export const instant = false;

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; cart?: string }>;
}) {
  const [query, settings] = await Promise.all([searchParams, getPublicSiteSettings()]);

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
        <InquiryForm
          product={query.product}
          cart={query.cart}
          whatsappNumber={settings.whatsappNumber}
          whatsappMessage={settings.whatsappMessage}
        />
      </section>
    </>
  );
}
