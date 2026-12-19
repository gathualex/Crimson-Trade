import Link from "next/link";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminCustomers() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  const { data: customers, error: customerError } = await supabase
    .from("User")
    .select("id,name,email,emailVerified,createdAt")
    .eq("role", "CUSTOMER")
    .order("createdAt", { ascending: false })
    .limit(200);
  if (customerError) throw new Error(`Could not load customer accounts: ${customerError.message}`);

  const customerIds = customers.map((customer) => customer.id);
  const [profilesResult, ordersResult, inquiriesResult] = customerIds.length
    ? await Promise.all([
      supabase.from("CustomerProfile").select("userId,company,phone").in("userId", customerIds),
      supabase.from("Order").select("userId").in("userId", customerIds),
      supabase.from("Inquiry").select("userId").in("userId", customerIds),
    ])
    : [
      { data: [], error: null },
      { data: [], error: null },
      { data: [], error: null },
    ];

  if (profilesResult.error) throw new Error(`Could not load customer profiles: ${profilesResult.error.message}`);
  if (ordersResult.error) throw new Error(`Could not count customer orders: ${ordersResult.error.message}`);
  if (inquiriesResult.error) throw new Error(`Could not count customer inquiries: ${inquiriesResult.error.message}`);

  const profilesByUser = new Map(profilesResult.data.map((profile) => [profile.userId, profile]));
  const orderCounts = new Map<string, number>();
  const inquiryCounts = new Map<string, number>();
  for (const order of ordersResult.data) {
    if (order.userId) orderCounts.set(order.userId, (orderCounts.get(order.userId) ?? 0) + 1);
  }
  for (const inquiry of inquiriesResult.data) {
    if (inquiry.userId) inquiryCounts.set(inquiry.userId, (inquiryCounts.get(inquiry.userId) ?? 0) + 1);
  }

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / CUSTOMERS</span><h1>Customer accounts</h1><p>Review registered customers and their order and inquiry activity.</p></div>
        <Link className="button button-outline" href="/admin">← Dashboard</Link>
      </div>
      <div className="admin-list">
        {customers.map((customer) => {
          const profile = profilesByUser.get(customer.id);
          return (
            <article className="inquiry-record" key={customer.id}>
              <div className="record-meta">
                <span className="eyebrow">Joined {new Date(customer.createdAt).toLocaleDateString()} · {customer.emailVerified ? "Email verified" : "Verification pending"}</span>
                <span>{orderCounts.get(customer.id) ?? 0} orders · {inquiryCounts.get(customer.id) ?? 0} inquiries</span>
              </div>
              <h2><Link href={`/admin/customers/${customer.id}`}>{customer.name || customer.email}</Link></h2>
              <p>{customer.email}{profile?.company ? ` · ${profile.company}` : ""}{profile?.phone ? ` · ${profile.phone}` : ""}</p>
              <Link className="text-link" href={`/admin/customers/${customer.id}`}>View account activity →</Link>
            </article>
          );
        })}
        {!customers.length && <div className="empty-state"><h2>No customer accounts yet.</h2><p>Registered customer accounts will appear here.</p></div>}
      </div>
    </section>
  );
}
