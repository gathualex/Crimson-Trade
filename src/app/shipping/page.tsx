import Link from "next/link";
import { ArrowRight, Box, Boxes, MapPin, PackageCheck, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ShippingPage() {
  const supabase = await createClient();
  const { data: carriers, error } = await supabase
    .from("ShippingMethod")
    .select("id,name,description,price")
    .eq("active", true)
    .order("name");
  if (error) throw new Error(`Could not load shipping methods: ${error.message}`);

  const carrierNames = carriers.map((carrier) => carrier.name).join(", ");

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow light-eyebrow">SHIPPING & FULFILLMENT</span>
          <h1>Delivery that fits<br />your order.</h1>
          <p>{carrierNames ? `${carrierNames} shipping options, matched to your order and destination.` : "Contact us to discuss shipping options for your order and destination."}</p>
        </div>
      </section>

      <div className="wrap shipping-page">
        <section className="shipping-intro" aria-labelledby="shipping-intro-heading">
          <span className="eyebrow">BUILT AROUND YOUR VOLUME</span>
          <h2 id="shipping-intro-heading">We’ll plan the details<br />with you.</h2>
          <p>
            Shipping options and costs are confirmed during the quote process. We do not publish fixed rates
            because destination, shipment dimensions, and carrier availability affect each order.
          </p>
        </section>

        <section className="shipping-carriers" aria-labelledby="shipping-carriers-heading">
          <div className="shipping-section-heading">
            <div>
              <span className="eyebrow">OUR SHIPPING CARRIERS</span>
              <h2 id="shipping-carriers-heading">Carriers we work with</h2>
              <p>
                Your quote confirms the available carrier, service, estimated transit, and cost for your delivery address.
              </p>
            </div>
          </div>
          <div className="shipping-carrier-grid">
            {carriers.length ? carriers.map((carrier) => {
              const normalizedName = carrier.name.toLowerCase();
              const CarrierIcon = normalizedName.includes("nex")
                ? MapPin
                : normalizedName.includes("fedex")
                  ? Truck
                  : PackageCheck;
              const price = carrier.price === null
                ? "Shipping quote required"
                : `Flat rate: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(carrier.price))}`;

              return (
                <article className="shipping-carrier-card" key={carrier.id}>
                  <span className="shipping-carrier-icon" aria-hidden="true"><CarrierIcon /></span>
                  <div>
                    <span className="eyebrow">CARRIER</span>
                    <h3>{carrier.name}</h3>
                    <p>{carrier.description}</p>
                    <small>{price}</small>
                  </div>
                </article>
              );
            }) : <p>No shipping methods are configured yet. Contact us for a delivery quote.</p>}
          </div>
        </section>

        <section className="shipping-options" aria-labelledby="shipping-options-heading">
          <div className="shipping-section-heading">
            <div>
              <span className="eyebrow">DELIVERY OPTIONS</span>
              <h2 id="shipping-options-heading">Choose what fits your shipment</h2>
              <p>We’ll help match the delivery type to your order size and receiving location.</p>
            </div>
          </div>
          <div className="shipping-methods">
            <article>
              <Box aria-hidden="true" />
              <span className="eyebrow">SMALLER ORDERS</span>
              <h3>Parcel shipping</h3>
              <p>Carrier and service level selected based on order size and destination.</p>
            </article>
            <article>
              <Boxes aria-hidden="true" />
              <span className="eyebrow">LARGER VOLUMES</span>
              <h3>Freight &amp; LTL</h3>
              <p>Less-than-truckload options for shipments that need freight handling.</p>
            </article>
            <article>
              <Truck aria-hidden="true" />
              <span className="eyebrow">PALLET SHIPMENTS</span>
              <h3>Pallet delivery</h3>
              <p>Coordinate receiving access, unloading capability, and delivery windows in advance.</p>
            </article>
          </div>
        </section>

        <section className="shipping-process" aria-labelledby="shipping-process-heading">
          <h2 id="shipping-process-heading">From quote to delivery</h2>
          <ol className="shipping-steps">
            <li>
              <span className="shipping-step-number">01</span>
              <div><b>Share your destination</b><p>Send the delivery address and any access or receiving restrictions.</p></div>
            </li>
            <li>
              <span className="shipping-step-number">02</span>
              <div><b>Review your shipping quote</b><p>We confirm the carrier, service, estimated transit, and shipping cost.</p></div>
            </li>
            <li>
              <span className="shipping-step-number">03</span>
              <div><b>Track your shipment</b><p>Tracking or freight details are shared once your order is dispatched.</p></div>
            </li>
          </ol>
          <Link className="button button-primary" href="/contact-us">
            Request a shipping quote <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </>
  );
}
