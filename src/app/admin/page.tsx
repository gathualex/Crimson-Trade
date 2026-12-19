import Link from "next/link";
import { auth } from "@/auth";
import { ReviewSetupNotice } from "@/components/review-setup-notice";
import { isProductReviewSchemaMissing } from "@/lib/product-reviews";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return (
      <>
        <section className="page-hero compact-hero">
          <div className="wrap">
            <span className="eyebrow light-eyebrow">CRIMSON TRADE ADMIN</span>
            <h1>Operations dashboard.</h1>
            <p>Administrator sign-in is required to manage the wholesale platform.</p>
          </div>
        </section>
        <section className="wrap account-area">
          <div className="account-card">
            <h2>Administrator access required</h2>
            <p>Sign in with an account assigned the ADMIN role.</p>
            <Link href="/my-account" className="button button-primary">Sign in</Link>
          </div>
        </section>
      </>
    );
  }

  const supabase = await createClient();
  const [products, orders, customers, inquiries, pendingReviews, paidOrders, recentOrders] = await Promise.all([
    supabase.from("Product").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("Order").select("id", { count: "exact", head: true }),
    supabase.from("User").select("id", { count: "exact", head: true }).eq("role", "CUSTOMER"),
    supabase.from("Inquiry").select("id", { count: "exact", head: true }).eq("status", "NEW"),
    supabase.from("ProductReview").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
    supabase.from("Order").select("total").in("status", ["PAID", "COMPLETED"]),
    supabase.from("Order").select("id,orderNumber,status,total,currency,createdAt").order("createdAt", { ascending: false }).limit(5),
  ]);
  if (products.error) throw new Error(`Could not count active products: ${products.error.message}`);
  if (orders.error) throw new Error(`Could not count orders: ${orders.error.message}`);
  if (customers.error) throw new Error(`Could not count customer accounts: ${customers.error.message}`);
  if (inquiries.error) throw new Error(`Could not count new inquiries: ${inquiries.error.message}`);
  const reviewsUnavailable = isProductReviewSchemaMissing(pendingReviews.error);
  if (pendingReviews.error && !reviewsUnavailable) {
    throw new Error(`Could not count pending reviews: ${pendingReviews.error.message}`);
  }
  if (reviewsUnavailable) {
    console.error("Product reviews are unavailable because their database table is missing.", pendingReviews.error?.message);
  }
  if (paidOrders.error) throw new Error(`Could not calculate sales: ${paidOrders.error.message}`);
  if (recentOrders.error) throw new Error(`Could not load recent orders: ${recentOrders.error.message}`);

  const salesTotal = paidOrders.data.reduce((total, order) => total + Number(order.total), 0);
  const metrics = [
    { title: "Sales", value: salesTotal.toFixed(2) },
    { title: "Orders", value: String(orders.count ?? 0), href: "/admin/orders" },
    { title: "Customers", value: String(customers.count ?? 0), href: "/admin/customers" },
    { title: "New inquiries", value: String(inquiries.count ?? 0), href: "/admin/inquiries" },
    { title: "Reviews to approve", value: reviewsUnavailable ? "Setup needed" : String(pendingReviews.count ?? 0), href: "/admin/reviews" },
    { title: "Active products", value: String(products.count ?? 0), href: "/admin/products" },
  ];

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h1>Welcome, {session.user.name || "team"}.</h1>
          <p>Keep customer requests, orders, and product feedback moving.</p>
        </div>
        <Link className="button button-primary" href="/admin/products">Manage products</Link>
      </div>
      {reviewsUnavailable && <ReviewSetupNotice admin />}
      <div className="admin-metrics">
        {metrics.map((metric) => (
          <article key={metric.title}>
            {metric.href
              ? <Link href={metric.href}><span>{metric.title}</span><b>{metric.value}</b></Link>
              : <><span>{metric.title}</span><b>{metric.value}</b></>}
          </article>
        ))}
      </div>
      <div className="admin-dashboard-grid">
        <section className="account-card">
          <div className="admin-section-heading">
            <div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent orders</h2></div>
            <Link href="/admin/orders">All orders →</Link>
          </div>
          {recentOrders.data.length
            ? <div className="order-list">{recentOrders.data.map((order) => (
              <div key={order.id}>
                <span>{order.orderNumber}<small>{new Date(order.createdAt).toLocaleDateString()}</small></span>
                <b>{order.status}</b>
                <strong>{order.currency} {Number(order.total).toFixed(2)}</strong>
              </div>
            ))}</div>
            : <p>No orders yet. New orders will appear here.</p>}
        </section>
        <section className="admin-quick-links">
          <h2>Needs attention</h2>
          <Link href="/admin/inquiries"><span><b>Wholesale inquiries</b><small>Respond to customer requests</small></span><span>→</span></Link>
          <Link href="/admin/reviews"><span><b>Product reviews</b><small>Approve feedback before publishing</small></span><span>→</span></Link>
          <Link href="/admin/orders"><span><b>Orders & fulfillment</b><small>Track orders and shipments</small></span><span>→</span></Link>
        </section>
      </div>
    </section>
  );
}
