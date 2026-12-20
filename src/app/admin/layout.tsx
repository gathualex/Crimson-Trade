import Link from "next/link";
import { auth } from "@/auth";
import { AdminNavigation } from "@/components/admin-navigation";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return children;

  return (
    <div className="admin-console">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <span className="admin-brand-mark">C</span>
          <span>CRIMSONTRENDZ<small>OPERATIONS</small></span>
        </Link>
        <AdminNavigation />
        <div className="admin-sidebar-account">
          <span>Signed in as</span>
          <strong>{session.user.name || session.user.email}</strong>
          <Link href="/">View storefront →</Link>
        </div>
      </aside>
      <div className="admin-workspace">
        <div className="admin-workspace-topbar">
          <span>ADMIN WORKSPACE · OPERATIONS</span>
          <div className="admin-topbar-actions">
            <Link href="/">View storefront</Link>
            <span>{session.user.email}</span>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
