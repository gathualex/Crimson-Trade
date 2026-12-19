import Link from "next/link";
import { auth } from "@/auth";
import { InquiryStatus } from "@/components/admin-record-actions";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminInquiries() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  const { data: inquiries, error: inquiryError } = await supabase
    .from("Inquiry")
    .select("id,userId,type,category,product,name,company,email,phone,estimatedQuantity,message,privacyConsent,status,createdAt")
    .order("createdAt", { ascending: false })
    .limit(100);
  if (inquiryError) throw new Error(`Could not load wholesale inquiries: ${inquiryError.message}`);

  const userIds = [...new Set(inquiries.map((item) => item.userId).filter((id): id is string => Boolean(id)))];
  const usersResult = userIds.length
    ? await supabase.from("User").select("id,name,email").in("id", userIds)
    : { data: [], error: null };
  if (usersResult.error) throw new Error(`Could not load inquiry account links: ${usersResult.error.message}`);
  const usersById = new Map(usersResult.data.map((user) => [user.id, user]));

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / SALES</span><h1>Wholesale inquiries</h1><p>Review requests and update their progress.</p></div>
        <Link className="button button-outline" href="/admin">← Dashboard</Link>
      </div>
      <div className="admin-list">
        {inquiries.map((item) => (
          <article className="inquiry-record" key={item.id}>
            <div className="record-meta"><span className="eyebrow">{item.type} · {new Date(item.createdAt).toLocaleString()}</span><InquiryStatus id={item.id} status={item.status}/></div>
            <h2>{item.name}{item.company ? ` · ${item.company}` : ""}</h2>
            <p>{item.email}{item.phone ? ` · ${item.phone}` : ""}</p>
            {item.userId && usersById.has(item.userId)
              ? <p><Link href={`/admin/customers/${item.userId}`}>Account: {usersById.get(item.userId)?.name || usersById.get(item.userId)?.email} · View customer activity</Link></p>
              : <p>Not linked to a customer account.</p>}
            {item.category && <p><b>Category:</b> {item.category}</p>}
            {item.product && <p><b>Product:</b> {item.product}</p>}
            {item.estimatedQuantity && <p><b>Estimated quantity:</b> {item.estimatedQuantity}</p>}
            <p className="record-message">{item.message}</p>
            <p><b>Privacy consent:</b> {item.privacyConsent ? "Recorded" : "Not recorded"}</p>
          </article>
        ))}
        {!inquiries.length && <div className="empty-state"><h2>No inquiries yet.</h2><p>New wholesale requests will appear here after the database is configured.</p></div>}
      </div>
    </section>
  );
}
