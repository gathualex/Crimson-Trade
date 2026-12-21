import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AccountActionForm } from "@/components/account-actions";
import { AccountLoginForm, AccountSignOutButton } from "@/components/account-login-form";
import { ProductReviewForm } from "@/components/product-review-form";
import { CustomerOrderHistory, type CustomerOrder, type CustomerOrderItem } from "@/components/customer-order-history";
import { ReviewSetupNotice } from "@/components/review-setup-notice";
import { isProductReviewSchemaMissing, reviewEligibleOrderStatuses } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="account-page"><div className="wrap account-loading" role="status">Loading your account…</div></div>}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const session = await auth();
  if (session?.user.role === "ADMIN") redirect("/admin");

  if (!session?.user) {
    return (
      <div className="account-page account-page-signin">
        <section className="account-page-heading">
          <div className="wrap">
            <span className="eyebrow">CUSTOMER ACCOUNT</span>
            <h1>Wholesale customer portal</h1>
            <p>Sign in or create an account to continue.</p>
          </div>
        </section>
        {(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) && (
          <div className="wrap">
            <p className="account-config-note" role="status">Account access requires Supabase Auth to be configured.</p>
          </div>
        )}
        <section className="wrap account-login-layout account-portal-layout">
          <div className="account-card account-login-card">
            <span className="eyebrow">RETURNING CUSTOMER</span>
            <h2>Welcome back</h2>
            <p className="account-card-intro">Sign in to your account.</p>
            <AccountLoginForm />
          </div>
          <AccountActionForm
            mode="register"
            className="account-register-card"
            eyebrow="NEW CUSTOMER"
            title="Create a wholesale account"
            showOptionalDetails={false}
          >
            <p className="account-register-intro">Create an account to keep your details and order history together.</p>
            <p className="account-register-note">Create your account and go straight to your account page—no email verification needed.</p>
          </AccountActionForm>
        </section>
      </div>
    );
  }

  const supabase = await createClient();
  const [ordersResult, linkedInquiriesResult, emailInquiriesResult, reviewsResult, productsResult] = await Promise.all([
    supabase
      .from("Order")
      .select("id,orderNumber,status,subtotal,tax,shipping,total,currency,billingAddress,shippingAddress,deliveryInstructions,createdAt")
      .eq("userId", session.user.id)
      .order("createdAt", { ascending: false })
      .limit(10),
    supabase
      .from("Inquiry")
      .select("id,type,category,product,estimatedQuantity,message,status,createdAt")
      .eq("userId", session.user.id)
      .order("createdAt", { ascending: false })
      .limit(30),
    supabase
      .from("Inquiry")
      .select("id,type,category,product,estimatedQuantity,message,status,createdAt")
      .eq("email", session.user.email.toLowerCase())
      .order("createdAt", { ascending: false })
      .limit(30),
    supabase
      .from("ProductReview")
      .select("id,productId,userId,rating,title,body,status,createdAt")
      .eq("userId", session.user.id)
      .order("createdAt", { ascending: false })
      .limit(50),
    supabase
      .from("Product")
      .select("id,slug,name")
      .eq("active", true)
      .order("name"),
  ]);
  if (ordersResult.error) throw new Error(`Could not load your order history: ${ordersResult.error.message}`);
  if (linkedInquiriesResult.error) throw new Error(`Could not load your inquiries: ${linkedInquiriesResult.error.message}`);
  if (emailInquiriesResult.error) throw new Error(`Could not load your inquiries: ${emailInquiriesResult.error.message}`);
  const reviewsUnavailable = isProductReviewSchemaMissing(reviewsResult.error);
  if (reviewsResult.error && !reviewsUnavailable) {
    throw new Error(`Could not load your reviews: ${reviewsResult.error.message}`);
  }
  if (reviewsUnavailable) {
    console.error("Product reviews are unavailable because their database table is missing.", reviewsResult.error?.message);
  }
  if (productsResult.error) throw new Error(`Could not load reviewable products: ${productsResult.error.message}`);

  const orders = ordersResult.data;
  const orderIds = orders.map((order) => order.id);
  const customerOrderItemsResult = orderIds.length
    ? await supabase
      .from("OrderItem")
      .select("id,orderId,lotNumber,productName,unitPrice,quantity,lineTotal")
      .in("orderId", orderIds)
    : { data: [], error: null };
  if (customerOrderItemsResult.error) throw new Error(`Could not load your order items: ${customerOrderItemsResult.error.message}`);
  const customerOrders: CustomerOrder[] = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    currency: order.currency,
    subtotal: Number(order.subtotal),
    tax: Number(order.tax),
    shipping: Number(order.shipping),
    total: Number(order.total),
    billingAddress: (order.billingAddress ?? {}) as Record<string, string | null>,
    shippingAddress: (order.shippingAddress ?? {}) as Record<string, string | null>,
    deliveryInstructions: order.deliveryInstructions,
    createdAt: order.createdAt,
  }));
  const customerOrderItems: CustomerOrderItem[] = (customerOrderItemsResult.data ?? []).map((item) => ({
    id: item.id,
    orderId: item.orderId,
    lotNumber: item.lotNumber,
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice),
    lineTotal: Number(item.lineTotal),
  }));
  const reviewableOrderIds = orders
    .filter((order) => reviewEligibleOrderStatuses.includes(order.status))
    .map((order) => order.id);
  const reviewItemsResult = reviewableOrderIds.length
    ? await supabase
      .from("OrderItem")
      .select("productId")
      .in("orderId", reviewableOrderIds)
      .not("productId", "is", null)
    : { data: [], error: null };
  if (reviewItemsResult.error) throw new Error(`Could not load eligible review products: ${reviewItemsResult.error.message}`);

  const purchasedProductIds = new Set(reviewItemsResult.data.map((item) => item.productId).filter(Boolean));
  const inquiriesById = new Map(
    [...linkedInquiriesResult.data, ...emailInquiriesResult.data].map((inquiry) => [inquiry.id, inquiry]),
  );
  const inquiries = [...inquiriesById.values()]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 30);
  const reviews = reviewsResult.data ?? [];
  const productsById = new Map(productsResult.data.map((product) => [product.id, product]));
  const reviewProducts = productsResult.data.filter((product) => purchasedProductIds.has(product.id)).map((product) => ({
    id: product.id,
    slug: product.slug,
    title: product.name,
  }));

  return (
    <div className="account-page">
      <section className="account-page-heading">
        <div className="wrap">
          <span className="eyebrow">CUSTOMER PORTAL</span>
          <h1>Welcome, {session.user.name || session.user.email}.</h1>
          <p>Your orders, wholesale inquiries, and product reviews.</p>
        </div>
      </section>
      <section className="wrap customer-dashboard-layout">
        <div className="customer-dashboard-main">
          <section className="account-card account-activity-card">
            <div className="account-section-heading">
              <div><span className="eyebrow">YOUR PURCHASES</span><h2>Order history</h2></div>
              <span className="account-count">{orders.length}</span>
            </div>
            <CustomerOrderHistory orders={customerOrders} items={customerOrderItems} />
          </section>

          <section className="account-card account-activity-card">
            <div className="account-section-heading">
              <div><span className="eyebrow">YOUR MESSAGES</span><h2>My inquiries</h2></div>
              <span className="account-count">{inquiries.length}</span>
            </div>
            {inquiries.length ? (
              <div className="account-activity-list">
                {inquiries.map((inquiry) => (
                  <article key={inquiry.id}>
                    <div className="account-activity-meta">
                      <strong>{inquiry.type}</strong>
                      <span className={`account-status status-${inquiry.status.toLowerCase()}`}>{inquiry.status.replaceAll("_", " ")}</span>
                    </div>
                    <p>{inquiry.category || inquiry.product || "Wholesale inquiry"}{inquiry.estimatedQuantity ? ` · ${inquiry.estimatedQuantity}` : ""}</p>
                    <p className="record-message">{inquiry.message}</p>
                    <small>{new Date(inquiry.createdAt).toLocaleDateString()}</small>
                  </article>
                ))}
              </div>
            ) : <p className="account-empty">Your submitted inquiries will appear here.</p>}
          </section>

          <section className="account-card account-activity-card">
            <div className="account-section-heading">
              <div><span className="eyebrow">YOUR FEEDBACK</span><h2>My reviews</h2></div>
              <span className="account-count">{reviews.length}</span>
            </div>
            {reviewsUnavailable ? (
              <ReviewSetupNotice />
            ) : reviews.length ? (
              <div className="account-activity-list">
                {reviews.map((review) => {
                  const product = productsById.get(review.productId);
                  return (
                    <article key={review.id}>
                      <div className="account-activity-meta">
                        <strong>{review.title}</strong>
                        <span className={`account-status status-${review.status.toLowerCase()}`}>
                          {review.status === "PENDING" ? "Awaiting approval" : review.status === "APPROVED" ? "Published" : "Not approved"}
                        </span>
                      </div>
                      {product && <Link className="account-product-link" href={`/product/${product.slug}`}>{product.name}</Link>}
                      <div className="account-review-rating" aria-label={`${review.rating} out of 5 stars`}>
                        {"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span>
                      </div>
                      <p className="record-message">{review.body}</p>
                      <small>{new Date(review.createdAt).toLocaleDateString()}</small>
                    </article>
                  );
                })}
              </div>
            ) : <p className="account-empty">You haven’t reviewed a product yet.</p>}
            {!reviewsUnavailable && (
              <div className="account-review-form-wrap">
                <h3>Write a product review</h3>
                <p>Reviews appear on the product page after approval.</p>
                <ProductReviewForm
                  products={reviewProducts}
                  reviewedProductIds={reviews.map((review) => review.productId)}
                />
              </div>
            )}
          </section>
        </div>
        <aside className="account-side customer-account-sidebar">
          <span className="eyebrow">ACCOUNT</span>
          <h3>{session.user.name || "Your profile"}</h3>
          <p>{session.user.email}</p>
          <p>Role: {session.user.role.toLowerCase()}</p>
          <Link className="button button-primary full-button" href="/shop">Continue shopping</Link>
          <AccountSignOutButton />
        </aside>
      </section>
    </div>
  );
}
