import Link from "next/link";
import { auth } from "@/auth";
import { OrderStatus } from "@/components/admin-record-actions";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminOrders() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  const { data: orders, error: orderError } = await supabase
    .from("Order")
    .select("id,orderNumber,userId,status,currency,total,createdAt")
    .order("createdAt", { ascending: false })
    .limit(100);
  if (orderError) throw new Error(`Could not load orders: ${orderError.message}`);

  const orderIds = orders.map((order) => order.id);
  const userIds = [...new Set(orders.map((order) => order.userId).filter((id): id is string => Boolean(id)))];
  const [usersResult, itemsResult, shipmentsResult, paymentsResult] = await Promise.all([
    userIds.length ? supabase.from("User").select("id,name,email").in("id", userIds) : Promise.resolve({ data: [], error: null }),
    orderIds.length ? supabase.from("OrderItem").select("id,orderId").in("orderId", orderIds) : Promise.resolve({ data: [], error: null }),
    orderIds.length ? supabase.from("Shipment").select("orderId,carrier,trackingNumber").in("orderId", orderIds) : Promise.resolve({ data: [], error: null }),
    orderIds.length ? supabase.from("Payment").select("orderId,provider,status").in("orderId", orderIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (usersResult.error) throw new Error(`Could not load customer accounts for orders: ${usersResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not count order items: ${itemsResult.error.message}`);
  if (shipmentsResult.error) throw new Error(`Could not load shipments: ${shipmentsResult.error.message}`);
  if (paymentsResult.error) throw new Error(`Could not load payment status: ${paymentsResult.error.message}`);

  const usersById = new Map(usersResult.data.map((user) => [user.id, user]));
  const itemCounts = new Map<string, number>();
  for (const item of itemsResult.data) itemCounts.set(item.orderId, (itemCounts.get(item.orderId) ?? 0) + 1);
  const shipmentsByOrder = new Map(shipmentsResult.data.map((shipment) => [shipment.orderId, shipment]));
  const paymentsByOrder = new Map(paymentsResult.data.map((payment) => [payment.orderId, payment]));

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / FULFILLMENT</span><h1>Orders</h1><p>Payment status must be verified with the configured gateway before marking an order paid.</p></div>
        <Link className="button button-outline" href="/admin">← Dashboard</Link>
      </div>
      <div className="admin-list">
        {orders.map((order) => (
          <article className="inquiry-record" key={order.id}>
            <div className="record-meta"><span className="eyebrow">{order.orderNumber} · {new Date(order.createdAt).toLocaleString()}</span><OrderStatus id={order.id} status={order.status}/></div>
            <h2>{(order.userId && usersById.get(order.userId)?.name) || (order.userId && usersById.get(order.userId)?.email) || "Guest customer"}</h2>
            {order.userId && usersById.has(order.userId)
              ? <p><Link href={`/admin/customers/${order.userId}`}>{usersById.get(order.userId)?.email} · View customer account</Link></p>
              : <p>Guest checkout · no customer account is linked.</p>}
            <p>{itemCounts.get(order.id) ?? 0} order line(s) · {order.currency} {Number(order.total).toFixed(2)}</p>
            {paymentsByOrder.get(order.id)?.provider === "manual" && <p><b>Payment:</b> Not collected. Confirm shipping costs before finalizing.</p>}
            {shipmentsByOrder.get(order.id)?.trackingNumber && <p><b>Tracking:</b> {shipmentsByOrder.get(order.id)?.carrier} · {shipmentsByOrder.get(order.id)?.trackingNumber}</p>}
          </article>
        ))}
        {!orders.length && <div className="empty-state"><h2>No orders yet.</h2><p>Orders will appear here after customers submit them.</p></div>}
      </div>
    </section>
  );
}
