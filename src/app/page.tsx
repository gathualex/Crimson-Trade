import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Headset,
  PackageCheck,
  Truck,
} from "lucide-react";
import { auth } from "@/auth";
import { HomeConditionPopup } from "@/components/home-condition-popup";
export const instant = false;

export default async function Home() {
  const session = await auth();
  const accountName = session?.user.name || session?.user.email;
  return (
    <>
      <section className="home-hero">
        <Image
          className="home-hero-background"
          src="/images/wholesale-pallets.webp"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <div className="wrap home-hero-grid">
          <div className="home-hero-copy">
            <span className="eyebrow">WHOLESALE MINOXIDIL SUPPLY</span>
            <h1>Wholesale distribution.</h1>
            <p>
              Factory cases, pallet orders, and dependable inventory for
              qualified business customers.
            </p>
            {accountName && (
              <p className="home-signed-in" role="status">
                <BadgeCheck size={16} /> You’re signed in as <b>{accountName}</b>
              </p>
            )}
            <div className="home-hero-actions">
              <Link href="/shop" className="button button-primary">
                {accountName ? "Continue shopping" : "View wholesale lots"} <ArrowRight size={16} />
              </Link>
              <Link href="/contact-us" className="home-contact-link">
                Contact sales
              </Link>
            </div>
            <div className="home-hero-note">
              <BadgeCheck size={16} />
              Built for retailers, distributors, and volume buyers
            </div>
          </div>
        </div>
      </section>

      <section className="home-benefits-section">
        <div className="wrap">
          <div className="home-section-heading">
            <span className="eyebrow">WHY CRIMSONTRENDZ</span>
            <h2>Wholesale supply built for volume.</h2>
            <p>Clear order options and real support from first inquiry to delivery.</p>
          </div>
          <div className="home-benefit-grid">
            <article>
              <Boxes />
              <h3>Factory-case quantities</h3>
              <p>Choose clearly defined case and pallet configurations.</p>
            </article>
            <article>
              <PackageCheck />
              <h3>Case and pallet orders</h3>
              <p>Options for retailers, resellers, and distributors.</p>
            </article>
            <article>
              <Truck />
              <h3>Shipping options</h3>
              <p>Parcel, freight, and pallet delivery across the U.S.</p>
            </article>
            <article>
              <Headset />
              <h3>Repeat-order support</h3>
              <p>Talk with our team about ongoing inventory needs.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-inventory-section">
        <div className="wrap home-inventory-grid">
          <div className="home-inventory-image">
            <Image
              src="/images/wholesale-truck.webp"
              width={1448}
              height={1088}
              alt="Palletized minoxidil cases beside a loaded delivery truck"
            />
            <span>CRIMSONTRENDZ · WHOLESALE</span>
          </div>
          <div className="home-inventory-copy">
            <span className="eyebrow">DISTRIBUTION</span>
            <h2>Real inventory.<br />Real volume.</h2>
            <p>
              Our wholesale program is built around factory cases and palletized
              shipments. Find a lot that fits your operation, then contact our
              team to confirm current availability and shipping details.
            </p>
            <Link className="text-link" href="/shipping">
              See shipping options <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-lots-section">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <span className="eyebrow">READY TO ORDER?</span>
              <h2>Choose a wholesale lot.</h2>
              <p>Start with a factory case or build a larger multi-case order.</p>
            </div>
            <Link className="text-link" href="/shop">
              Browse all lots <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-contact-band">
        <div className="wrap home-contact-inner">
          <div>
            <span className="eyebrow">NEED A QUOTE?</span>
            <h2>Talk with our wholesale team.</h2>
            <p>We can help confirm availability, order quantities, and delivery options.</p>
          </div>
          <Link href="/contact-us" className="button button-white">
            Contact sales <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <HomeConditionPopup />
    </>
  );
}
