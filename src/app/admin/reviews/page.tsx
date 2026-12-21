import Link from "next/link";
import { auth } from "@/auth";
import { AdminReviewStatus } from "@/components/admin-review-status";
import { AdminReviewManager } from "@/components/admin-review-manager";
import { ReviewSetupNotice } from "@/components/review-setup-notice";
import { isProductReviewSchemaMissing } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminReviews() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  let { data: reviews, error } = await supabase
    .from("ProductReview")
    .select("id,productId,userId,reviewerName,rating,title,body,status,createdAt")
    .order("createdAt", { ascending: false })
    .limit(200);
  if (error?.code === "42703" || error?.message?.includes("reviewerName")) {
    const fallback = await supabase
      .from("ProductReview")
      .select("id,productId,userId,rating,title,body,status,createdAt")
      .order("createdAt", { ascending: false })
      .limit(200);
    reviews = fallback.data?.map((review) => ({...review, reviewerName: null})) ?? null;
    error = fallback.error;
  }
  if (isProductReviewSchemaMissing(error)) {
    console.error("Product reviews are unavailable because their database table is missing.", error?.message);
    return (
      <section className="wrap admin-page">
        <div className="admin-heading">
          <div><span className="eyebrow">CUSTOMER FEEDBACK</span><h1>Product reviews</h1></div>
        </div>
        <ReviewSetupNotice admin />
      </section>
    );
  }
  if (error) throw new Error(`Could not load product reviews: ${error.message}`);
  const loadedReviews = reviews ?? [];

  const productIds = [...new Set(loadedReviews.map((review) => review.productId))];
  const userIds = [...new Set(loadedReviews.map((review) => review.userId))];
  const [productsResult, allProductsResult, usersResult] = await Promise.all([
    productIds.length
      ? supabase.from("Product").select("id,name,slug").in("id", productIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("Product").select("id,name,slug").eq("active", true).order("name"),
    userIds.length
      ? supabase.from("User").select("id,name,email").in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (productsResult.error) throw new Error(`Could not load reviewed products: ${productsResult.error.message}`);
  if (allProductsResult.error) throw new Error(`Could not load products: ${allProductsResult.error.message}`);
  if (usersResult.error) throw new Error(`Could not load review authors: ${usersResult.error.message}`);

  const productsById = new Map(productsResult.data.map((product) => [product.id, product]));
  const usersById = new Map(usersResult.data.map((user) => [user.id, user]));
  const pendingCount = loadedReviews.filter((review) => review.status === "PENDING").length;

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div>
          <span className="eyebrow">CUSTOMER FEEDBACK</span>
          <h1>Product reviews</h1>
          <p>Approve reviews to publish them on the product pages.</p>
        </div>
        <span className="admin-count-pill">{pendingCount} awaiting review</span>
      </div>
      <AdminReviewManager products={allProductsResult.data} />
      <div className="admin-list">
        {loadedReviews.map((review) => {
          const product = productsById.get(review.productId);
          const customer = usersById.get(review.userId);
          const reviewerName = "reviewerName" in review ? review.reviewerName as string|null : null;
          return (
            <article className="inquiry-record admin-review-card" key={review.id}>
              <div className="record-meta">
                <span className="eyebrow">{new Date(review.createdAt).toLocaleDateString()}</span>
                <AdminReviewStatus id={review.id} status={review.status} />
              </div>
              <div className="admin-review-rating" aria-label={`${review.rating} out of 5 stars`}>
                {"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span>
                <b>{review.rating}/5</b>
              </div>
              <h2>{review.title}</h2>
              <p className="record-message">{review.body}</p>
              <div className="admin-review-footer">
                <span>{reviewerName || customer?.name || customer?.email || "Customer"}{!reviewerName && customer?.name ? ` · ${customer.email}` : ""}</span>
                {product
                  ? <Link href={`/product/${product.slug}`}>{product.name}</Link>
                  : <span>Product no longer available</span>}
              </div>
            </article>
          );
        })}
        {!loadedReviews.length && (
          <div className="empty-state">
            <h2>No reviews yet</h2>
            <p>Customer reviews will appear here for approval.</p>
          </div>
        )}
      </div>
    </section>
  );
}
