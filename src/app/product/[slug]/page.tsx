import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, Star, Truck } from "lucide-react";
import { dropperPipetteLots, products } from "@/lib/catalog";
import { ReviewSetupNotice } from "@/components/review-setup-notice";
import { isProductReviewSchemaMissing } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";
import { getStoreProduct, getStoreProducts } from "@/lib/store-catalog";
import { AddToCart, ComplimentaryPipetteOverlay, ProductGrid } from "@/components/storefront";

export const instant = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStoreProduct(slug);
  return { title: product?.title ?? "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([getStoreProduct(slug), getStoreProducts()]);
  if (!product) notFound();

  const related = allProducts.filter((item) => item.category === product.category && item.slug !== slug).slice(0, 3);
  const price = product.price !== undefined && product.price !== null
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: product.currency || "USD" }).format(product.price)
    : "Pricing available by quote";
  const pricePerBox = product.pricePerBox !== undefined && product.pricePerBox !== null
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: product.currency || "USD" }).format(product.pricePerBox)
    : null;

  const supabase = await createClient();
  const reviewsQuery = product.id
    ? supabase
        .from("ProductReview")
        .select("id,reviewerName,rating,title,body,createdAt")
        .eq("productId", product.id)
        .eq("status", "APPROVED")
        .order("createdAt", { ascending: false })
        .limit(30)
    : null;
  const reviewsResult = reviewsQuery
    ? await reviewsQuery
    : { data: [], error: null };
  type ReviewQueryRow = {id:string;reviewerName?:string|null;rating:number;title:string;body:string;createdAt:string};
  type ReviewQueryResult = {data:ReviewQueryRow[]|null;error:{code?:string;message?:string}|null};
  let publicReviewsResult: ReviewQueryResult = reviewsResult as ReviewQueryResult;
  if (reviewsResult.error?.code === "42703" || reviewsResult.error?.message?.includes("reviewerName")) {
    publicReviewsResult = reviewsQuery
      ? await supabase
          .from("ProductReview")
          .select("id,rating,title,body,createdAt")
          .eq("productId", product.id!)
          .eq("status", "APPROVED")
          .order("createdAt", { ascending: false })
          .limit(30)
          .then((result)=>({...result,data:result.data?.map((review)=>({...review,reviewerName:null}))??null}))
      : { data: [], error: null };
  }
  const reviewsUnavailable = isProductReviewSchemaMissing(publicReviewsResult.error);
  if (publicReviewsResult.error && !reviewsUnavailable) {
    throw new Error(`Could not load product reviews: ${publicReviewsResult.error.message}`);
  }
  if (reviewsUnavailable) {
    console.error("Product reviews are unavailable because their database table is missing.", publicReviewsResult.error?.message);
  }
  const reviews = (publicReviewsResult.data ?? []).map((review) => ({
    ...review,
    reviewerName: "reviewerName" in review ? review.reviewerName as string|null : null,
  }));
  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  return (
    <div className="wrap product-page">
      <div className="breadcrumbs">
        <Link href="/shop"><ArrowLeft size={14} /> Back to shop</Link>
        <span>/</span>
        <span>{product.category}</span>
      </div>
      <div className="product-detail">
        <div className="product-gallery">
          <div className="main-product-image">
            <Image src={product.image} width={700} height={460} alt={product.title} priority />
            {dropperPipetteLots.has(product.lot) && <ComplimentaryPipetteOverlay/>}
            <span className="product-tag">{product.category}</span>
          </div>
          <div className="image-caption">CRIMSONTRENDZ / WHOLESALE CATALOG</div>
        </div>
        <div className="product-summary">
          <span className="eyebrow">{product.lot} · {product.quantity}</span>
          <h1>{product.title}</h1>
          <div className="quote-price">{price}</div>
          <div className="availability">
            <span />
            <div>
              <b>{product.available ? "Verified inventory available" : "Confirm current availability"}</b>
              <small>Order eligibility depends on destination and business requirements.</small>
            </div>
          </div>
          <div className="product-actions">
            <AddToCart product={product} />
            <Link className="button button-outline" href={`/contact-us?product=${encodeURIComponent(product.title)}`}>Contact sales <ArrowRight size={16} /></Link>
          </div>
          <div className="product-assurance">
            <div><Check size={15} /> Configurations subject to confirmation</div>
            <div><Truck size={15} /> Delivery options for your order</div>
            <Link href="/product-authenticity">Product authenticity guide <ArrowRight size={14} /></Link>
          </div>
          <div className="spec-list">
            <h3>Configuration details</h3>
            <div><span>Lot number</span><b>{product.lot}</b></div>
            <div><span>Category</span><b>{product.category}</b></div>
            <div><span>Order quantity</span><b>{product.quantity}</b></div>
            {product.totalBoxes !== undefined && product.totalBoxes !== null && <div><span>Total blue boxes</span><b>{product.totalBoxes}</b></div>}
            {pricePerBox && <div><span>Price per box</span><b>{pricePerBox}</b></div>}
            {product.complimentaryProduct && <div><span>Complimentary product</span><b>{product.complimentaryProduct}</b></div>}
          </div>
        </div>
      </div>
      <section className="product-information">
        <div className="product-description">
          <span className="eyebrow">PRODUCT DETAILS</span>
          <h2>About this lot</h2>
          <p>{product.description}</p>
        </div>
        {dropperPipetteLots.has(product.lot) && product.complimentaryProduct && (
          <aside className="product-dropper-information">
            <Image src="/images/shop/dropper-pipettes.jpeg" width={220} height={220} alt="Complimentary 3 ml dropper pipettes" />
            <div>
              <span className="eyebrow">COMPLIMENTARY ADDITION</span>
              <h2>3 ml dropper pipettes</h2>
              <p><b>{product.complimentaryProduct}</b></p>
              <p>Included with this lot configuration. Confirm the final quantity and packaging when our team prepares your order.</p>
            </div>
          </aside>
        )}
      </section>
      <section className="shipping-note">
        <Truck />
        <div>
          <b>Need delivery details?</b>
          <p>Shipping method and costs depend on destination and order size. Our team will include delivery options with your quote.</p>
        </div>
        <Link href="/shipping">Shipping information <ArrowRight size={14} /></Link>
      </section>
      <section className="product-reviews-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CUSTOMER FEEDBACK</span>
            <h2>Product reviews</h2>
            {reviews.length > 0 && (
              <p className="product-review-summary">
                <RatingStars rating={averageRating} />
                <strong>{averageRating.toFixed(1)} out of 5</strong> · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </p>
            )}
          </div>
          <Link className="text-link" href="/my-account">Write a review →</Link>
        </div>
        {reviewsUnavailable ? (
          <ReviewSetupNotice />
        ) : reviews.length ? (
          <div className="public-review-list">
            {reviews.map((review) => (
              <article className="public-review-card" key={review.id}>
                <RatingStars rating={review.rating} />
                <h3>{review.title}</h3>
                <p>{review.body}</p>
                <small>{review.reviewerName || "Customer"} · {new Date(review.createdAt).toLocaleDateString()}</small>
              </article>
            ))}
          </div>
        ) : (
          <p className="product-reviews-empty">There are no published reviews yet. Sign in to share your experience.</p>
        )}
      </section>
      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading">
            <div><span className="eyebrow">MORE TO EXPLORE</span><h2>Related configurations</h2></div>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="review-stars" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={15}
          fill={index < Math.round(rating) ? "currentColor" : "none"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
