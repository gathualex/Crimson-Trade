import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "A Comprehensive Guide to Identifying Fake Kirkland Minoxidil",
  description:
    "A guide to counterfeit-product risks, packaging differences, product checks, and safer ways to verify a minoxidil purchase.",
};

type GuideFigureProps = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  className?: string;
  preload?: boolean;
};

function GuideFigure({
  src,
  alt,
  caption,
  width,
  height,
  className = "",
  preload = false,
}: GuideFigureProps) {
  return (
    <figure className={`authenticity-figure ${className}`}>
      <Image
        src={src}
        width={width}
        height={height}
        alt={alt}
        sizes="(max-width: 700px) 100vw, 760px"
        preload={preload}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

const guideContents = [
  ["dangers", "The dangers of counterfeit products"],
  ["marketplaces", "Where the source guide says fakes are sold"],
  ["packaging", "Packaging differences"],
  ["expiry-seal", "Expiry dates and bottle seals"],
  ["droppers", "Dropper differences"],
  ["appearance", "Product appearance and texture"],
  ["scent", "Scent differences"],
  ["crystallization", "The crystallization test"],
  ["expiry-dates", "The role of expiry dates"],
  ["price", "Price as an indicator"],
  ["buying", "How to buy more safely"],
];

export default function ProductAuthenticityPage() {
  return (
    <div className="authenticity-guide">
      <div className="authenticity-guide-wrap wrap">
        <nav className="authenticity-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Product guide</span>
        </nav>

        <header className="authenticity-guide-header">
          <span className="eyebrow">CUSTOMER INFORMATION · PRODUCT GUIDE</span>
          <p className="authenticity-guide-date">Originally published July 8, 2025</p>
          <h1>A Comprehensive Guide to Identifying Fake Kirkland Minoxidil</h1>
          <p className="authenticity-guide-intro">
            Kirkland Minoxidil is a popular hair-loss treatment. Its demand has also led to counterfeit
            products appearing in the market. This guide describes the risks and checks discussed in the
            supplied article, alongside important context about what packaging and at-home observations can
            and cannot establish.
          </p>
        </header>

        <GuideFigure
          src="/images/product-authenticity/cover-packaging.png"
          alt="Two Kirkland Minoxidil packages labelled as new and old packaging in the source guide"
          caption="The source guide compares package designs. Packaging can change between markets and production runs."
          width={1000}
          height={562}
          className="authenticity-cover-figure"
          preload
        />

        <div className="authenticity-content-layout">
          <aside className="authenticity-toc">
            <span className="eyebrow">IN THIS GUIDE</span>
            <ol>
              {guideContents.map(([id, title], index) => (
                <li key={id}>
                  <a href={`#${id}`}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {title}
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <article className="authenticity-article">
            <section id="dangers">
              <span className="authenticity-section-number">01 / PRODUCT SAFETY</span>
              <h2>The dangers of counterfeit Kirkland Minoxidil</h2>
              <p>
                The source article warns that counterfeit products may not contain the ingredients or
                concentration shown on the label. Unknown ingredients or poor handling can pose risks, and
                an ineffective product can delay appropriate care. The article lists possible concerns such
                as:
              </p>
              <ul className="authenticity-risk-list">
                <li>
                  <strong>Skin irritation:</strong> redness, itching, or burns may occur with an unsuitable
                  or contaminated product.
                </li>
                <li>
                  <strong>Lack of effectiveness:</strong> a product with an incorrect concentration may not
                  work as expected.
                </li>
                <li>
                  <strong>Unknown ingredients:</strong> unverified contents may trigger an unwanted reaction.
                </li>
                <li>
                  <strong>Financial loss:</strong> a counterfeit purchase can waste money and delay getting
                  reliable advice.
                </li>
              </ul>
              <div className="authenticity-safety-note" role="note">
                If you experience a reaction, stop using the product and contact a healthcare professional.
                Seek urgent care for severe symptoms.
              </div>
            </section>

            <section id="marketplaces">
              <span className="authenticity-section-number">02 / SELLER CHECKS</span>
              <h2>Where the source guide says fakes are sold</h2>
              <p>
                The supplied article names eBay UK and OnBuy as places where shoppers should be cautious. It
                makes claims about marketplace rules, product listings, and older packaging. Those claims
                reflect the source article and may no longer be current; marketplace policies and listings
                change. A platform or seller name alone does not prove that a particular product is genuine
                or counterfeit.
              </p>
              <div className="authenticity-marketplace-grid">
                <article>
                  <h3>eBay UK</h3>
                  <p>
                    The source article states that genuine Kirkland Minoxidil listings had been removed under
                    the platform’s product rules and warns that listings may imitate genuine packaging.
                    Check the current platform policy and verify a seller’s supply chain independently.
                  </p>
                </article>
                <article>
                  <h3>OnBuy</h3>
                  <p>
                    The source article says some listings appear similar to genuine products and refers to
                    older package designs. Listing photos and packaging differences are not reliable proof
                    of contents or authenticity.
                  </p>
                </article>
              </div>
              <GuideFigure
                src="/images/product-authenticity/marketplace-example.png"
                alt="Marketplace listing screenshot included in the supplied guide"
                caption="Marketplace screenshot reproduced from the supplied guide; it is not a current endorsement or verification of a listing."
                width={934}
                height={608}
                className="authenticity-figure-contained"
              />
            </section>

            <section id="packaging">
              <span className="authenticity-section-number">03 / PACKAGING</span>
              <h2>Packaging differences: how to spot a fake</h2>
              <p>
                The source article says Costco changed its packaging from the start of 2024 and replaced an
                older honeycomb design. Package artwork can vary by region and production run, however, so
                an older-looking box or a single design difference cannot authenticate a product.
              </p>
              <GuideFigure
                src="/images/product-authenticity/packaging-comparison.png"
                alt="New and old Kirkland Minoxidil packaging shown side by side"
                caption="New and older package designs shown in the source article."
                width={1080}
                height={607}
              />
            </section>

            <section id="expiry-seal">
              <span className="authenticity-section-number">04 / PACKAGE DETAILS</span>
              <h2>Expiry dates and bottle seals</h2>
              <p>
                The source guide claims that expiry information on genuine products may be embossed rather
                than printed, and discusses differences in bottle seals. These details can vary by market
                and batch. Do not rely on a tactile check, a seal, or a photograph as proof; contact the
                manufacturer or a qualified product-safety authority if you need verification.
              </p>
              <GuideFigure
                src="/images/product-authenticity/expiry-and-seal.png"
                alt="Bottle labels and package details compared in the source guide"
                caption="Package details shown in the source guide; visual inspection alone cannot confirm authenticity."
                width={1179}
                height={1172}
                className="authenticity-figure-contained"
              />
            </section>

            <section id="droppers">
              <span className="authenticity-section-number">05 / INCLUDED ACCESSORIES</span>
              <h2>Dropper differences</h2>
              <p>
                The article describes counterfeit-product droppers as sometimes thinner or lower quality
                than the genuine version. The supplied photographs show examples from that article, but
                accessories can vary and are not a dependable way to identify what a bottle contains.
              </p>
              <div className="authenticity-figure-grid">
                <GuideFigure
                  src="/images/product-authenticity/dropper-components.png"
                  alt="Dropper components shown in the source guide"
                  caption="Dropper components pictured in the source guide."
                  width={402}
                  height={480}
                />
                <GuideFigure
                  src="/images/product-authenticity/dropper-profile.png"
                  alt="A dropper held upright, as pictured in the source guide"
                  caption="A dropper pictured in the source guide."
                  width={263}
                  height={480}
                />
              </div>
            </section>

            <section id="appearance">
              <span className="authenticity-section-number">06 / PRODUCT APPEARANCE</span>
              <h2>Product appearance and texture</h2>
              <p>
                The source article describes genuine liquid as slightly yellowish and somewhat oily, and
                says counterfeit products may look unusually yellow or clear. It also notes that formula
                changes may affect how quickly residue forms. Colour, clarity, and texture vary and cannot
                establish a product’s ingredients, strength, or safety.
              </p>
              <GuideFigure
                src="/images/product-authenticity/liquid-appearance.jpg"
                alt="Liquid appearance comparison from the source guide"
                caption="A visual comparison reproduced from the source guide; appearance is not an authenticity test."
                width={168}
                height={300}
                className="authenticity-figure-contained authenticity-liquid-figure"
              />
            </section>

            <section id="scent">
              <span className="authenticity-section-number">07 / PRODUCT APPEARANCE</span>
              <h2>Scent differences</h2>
              <p>
                The source article describes a strong alcohol-like scent in genuine Minoxidil and says some
                imitations may smell lighter. Smell is subjective and cannot identify ingredients or prove
                authenticity. Do not deliberately sniff a product you suspect may be unsafe.
              </p>
            </section>

            <section id="crystallization">
              <span className="authenticity-section-number">08 / HOME TESTS</span>
              <h2>The crystallization test</h2>
              <p>
                The source article describes a home crystallization test and discusses changes in how
                quickly residue may form. This is not a validated way to authenticate a product: residue or
                crystals cannot establish what is in a bottle or whether it is safe.
              </p>
              <div className="authenticity-safety-note authenticity-safety-note-strong" role="note">
                Do not use a crystallization, smell, colour, or skin test to decide whether to apply a
                questionable product. Keep it in its original packaging and ask the seller, manufacturer,
                pharmacist, or local product-safety authority to advise you.
              </div>
              <GuideFigure
                src="/images/product-authenticity/source-test-illustration.png"
                alt="Illustration included in the source article's section about at-home testing"
                caption="Illustration reproduced from the source guide; it does not demonstrate a reliable authenticity test."
                width={701}
                height={287}
              />
            </section>

            <section id="expiry-dates">
              <span className="authenticity-section-number">09 / DATE CHECKS</span>
              <h2>The role of expiry dates in spotting fakes</h2>
              <p>
                The source article says that some counterfeit products may display unrealistic expiry
                dates, and describes 18 months as a usual shelf life for genuine Kirkland Minoxidil. Expiry
                periods and date formats can change by product, region, and batch. Use the date and storage
                instructions printed on the product, and ask the manufacturer about anything unclear.
              </p>
            </section>

            <section id="price">
              <span className="authenticity-section-number">10 / PRICE</span>
              <h2>Price as an indicator (UK only)</h2>
              <p>
                The source article suggests treating a six-month supply priced below £40 as suspicious and
                explains this using UK import and handling costs. That figure is specific to the source
                article’s UK context and date, not a universal pricing rule. A low price can be a reason to
                check a seller more carefully, but price alone cannot prove a product is counterfeit.
              </p>
            </section>

            <section id="buying">
              <span className="authenticity-section-number">11 / SAFER PURCHASES</span>
              <h2>How to buy more safely</h2>
              <p>To reduce the risk of buying an unverified product:</p>
              <ul className="authenticity-buying-list">
                <li>
                  <strong>Choose a traceable seller.</strong> Prefer a reputable retailer that identifies
                  its business, provides a receipt, and can explain its sourcing.
                </li>
                <li>
                  <strong>Be cautious with third-party listings.</strong> Treat unusually low prices or
                  missing seller information as reasons to ask questions, not as proof either way.
                </li>
                <li>
                  <strong>Check reviews carefully.</strong> Look for a pattern of detailed feedback, while
                  remembering that reviews do not authenticate a product.
                </li>
                <li>
                  <strong>Keep the packaging and proof of purchase.</strong> If you have concerns, save
                  photographs and contact the seller using independently verified contact details.
                </li>
              </ul>
            </section>

            <div className="authenticity-final-note" role="note">
              <strong>Important:</strong> No package feature, scent, texture, price, or at-home test can
              confirm the contents or safety of a specific product. When in doubt, do not use it until you
              have checked with a qualified source. This guide is general information, not medical advice
              or an authentication service.
            </div>

            <p className="authenticity-source-note">
              Source: “A Comprehensive Guide to Identifying Fake Kirkland Minoxidil,” supplied as a PDF
              dated July 8, 2025. Text adapted and photographs reproduced with permission; editorial safety
              clarifications have been added.
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}
