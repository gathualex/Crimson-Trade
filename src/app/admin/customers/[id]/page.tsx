import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { ReviewSetupNotice } from "@/components/review-setup-notice";
import { isProductReviewSchemaMissing } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminCustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }
  const { id } = await params;
  const supabase = await createClient();
  const { data: customer, error: customerError } = await supabase
    .from("User")
    .select("id,name,email,role,emailVerified")
    .eq("id", id)
    .maybeSingle();
  if (customerError) throw new Error(`Could not load customer account: ${customerError.message}`);
  if (!customer || customer.role !== "CUSTOMER") notFound();

  const [profileResult, ordersResult, inquiriesResult, reviewsResult] = await Promise.all([
    supabase.from("CustomerProfile").select("company,phone").eq("userId", customer.id).maybeSingle(),
    supabase.from("Order").select("id,orderNumber,status,total,currency,createdAt").eq("userId", customer.id).order("createdAt", { ascending: false }).limit(50),
    supabase.from("Inquiry").select("id,type,status,createdAt,category,product,estimatedQuantity,message").eq("userId", customer.id).order("createdAt", { ascending: false }).limit(50),
    supabase.from("ProductReview").select("id,productId,rating,title,body,status,createdAt").eq("userId", customer.id).order("createdAt", { ascending: false }).limit(50),
  ]);
  if (profileResult.error) throw new Error(`Could not load customer profile: ${profileResult.error.message}`);
  if (ordersResult.error) throw new Error(`Could not load customer orders: ${ordersResult.error.message}`);
  if (inquiriesResult.error) throw new Error(`Could not load customer inquiries: ${inquiriesResult.error.message}`);
  const reviewsUnavailable = isProductReviewSchemaMissing(reviewsResult.error);
  if (reviewsResult.error && !reviewsUnavailable) {
    throw new Error(`Could not load customer reviews: ${reviewsResult.error.message}`);
  }
  if (reviewsUnavailable) {
    console.error("Product reviews are unavailable because their database table is missing.", reviewsResult.error?.message);
  }

  const orderIds = ordersResult.data.map((order) => order.id);
  const reviews = reviewsResult.data ?? [];
  const reviewProductIds = [...new Set(reviews.map((review) => review.productId))];
  const [itemsResult, productsResult] = await Promise.all([
    orderIds.length
      ? supabase.from("OrderItem").select("id,orderId,lotNumber,quantity,productName").in("orderId", orderIds)
      : Promise.resolve({ data: [], error: null }),
    reviewProductIds.length
      ? supabase.from("Product").select("id,name,slug").in("id", reviewProductIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (itemsResult.error) throw new Error(`Could not load order items: ${itemsResult.error.message}`);
  if (productsResult.error) throw new Error(`Could not load reviewed products: ${productsResult.error.message}`);
  const itemsByOrder = new Map<string, typeof itemsResult.data>();
  for (const item of itemsResult.data) {
    const items = itemsByOrder.get(item.orderId) ?? [];
    items.push(item);
    itemsByOrder.set(item.orderId, items);
  }
  const productsById = new Map(productsResult.data.map((product) => [product.id, product]));
  const profile = profileResult.data;
  const orders = ordersResult.data;
  const inquiries = inquiriesResult.data;

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / CUSTOMER ACCOUNT</span><h1>{customer.name || customer.email}</h1><p>{customer.email}{profile?.company ? ` · ${profile.company}` : ""}{profile?.phone ? ` · ${profile.phone}` : ""}</p></div>
        <Link className="button button-outline" href="/admin/customers">← Customers</Link>
      </div>
      <div className="admin-content admin-customer-content">
        <div className="account-card">
          <span className="eyebrow">ACCOUNT SIGN-IN</span>
          <h2>Login details</h2>
          <p><b>Email:</b> {customer.email}</p>
          <p><b>Email verification:</b> {customer.emailVerified ? `Verified ${new Date(customer.emailVerified).toLocaleDateString()}` : "Pending verification"}</p>
          <p>Customers sign in at <Link href="/my-account">/my-account</Link>. Passwords are not visible to administrators; customers can reset them at <Link href="/my-account/forgot-password">Forgot password</Link>.</p>
        </div>
        <div className="account-card">
          <span className="eyebrow">ORDERS</span>
          <h2>Order history</h2>
          {orders.length ? <div className="admin-list">{orders.map((order) => {
            const items = itemsByOrder.get(order.id) ?? [];
            return (
              <article className="inquiry-record" key={order.id}>
                <div className="record-meta"><span className="eyebrow">{order.orderNumber} · {new Date(order.createdAt).toLocaleString()}</span><b>{order.status}</b></div>
                <p>{items.length} item(s) · {order.currency} {Number(order.total).toFixed(2)}</p>
                {items.map((item) => <p key={item.id}>{item.lotNumber} · {item.quantity} × {item.productName}</p>)}
              </article>
            );
          })}</div> : <p>No orders are linked to this account.</p>}
        </div>
        <div className="account-card">
          <span className="eyebrow">INQUIRIES</span>
          <h2>Wholesale inquiries</h2>
          {inquiries.length ? <div className="admin-list">{inquiries.map((inquiry) => <article className="inquiry-record" key={inquiry.id}>
            <div className="record-meta"><span className="eyebrow">{inquiry.type} · {new Date(inquiry.createdAt).toLocaleString()}</span><b>{inquiry.status}</b></div>
            <p>{inquiry.category && <><b>Category:</b> {inquiry.category} · </>}{inquiry.product && <><b>Product:</b> {inquiry.product}</>}</p>
            {inquiry.estimatedQuantity && <p><b>Estimated quantity:</b> {inquiry.estimatedQuantity}</p>}
            <p className="record-message">{inquiry.message}</p>
          </article>)}</div> : <p>No inquiries are linked to this account.</p>}
        </div>
        <div className="account-card">
          <span className="eyebrow">REVIEWS</span>
          <h2>Product reviews</h2>
          {reviewsUnavailable ? <ReviewSetupNotice admin /> : reviews.length ? <div className="admin-list">{reviews.map((review) => {
            const product = productsById.get(review.productId);
            return (
              <article className="inquiry-record" key={review.id}>
                <div className="record-meta">
                  <span className="eyebrow">{new Date(review.createdAt).toLocaleDateString()} · {review.rating}/5</span>
                  <b>{review.status === "PENDING" ? "Awaiting approval" : review.status === "APPROVED" ? "Published" : "Not approved"}</b>
                </div>
                <h2>{review.title}</h2>
                {product && <p><Link href={`/product/${product.slug}`}>{product.name}</Link></p>}
                <p className="record-message">{review.body}</p>
              </article>
            );
          })}</div> : <p>No product reviews are linked to this account.</p>}
        </div>
      </div>
    </section>
  );
}
