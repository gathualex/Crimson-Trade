"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Inbox,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Tags,
  Truck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

const groups: { label: string; links: { href: string; label: string; icon: LucideIcon }[] }[] = [
  { label: "Workspace", links: [{ href: "/admin", label: "Overview", icon: BarChart3 }] },
  { label: "Sales & customers", links: [
    { href: "/admin/inquiries", label: "Inquiries", icon: Inbox },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/admin/reviews", label: "Reviews", icon: Star },
    { href: "/admin/customers", label: "Customers", icon: UsersRound },
  ] },
  { label: "Store setup", links: [
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/shipping", label: "Shipping", icon: Truck },
    { href: "/admin/settings", label: "Website settings", icon: Settings },
  ] },
];

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav className="admin-navigation" aria-label="Admin navigation">
      {groups.map((group) => (
        <div className="admin-navigation-group" key={group.label}>
          <span className="admin-navigation-label">{group.label}</span>
          {group.links.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link className={`admin-navigation-link${active ? " is-active" : ""}`} href={href} key={href} aria-current={active ? "page" : undefined}>
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
