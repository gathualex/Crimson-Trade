import Link from "next/link";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminCategoryManager } from "@/components/admin-category-manager";
export const instant=false;
export default async function AdminCategories(){const session=await auth();if(session?.user.role!=="ADMIN")return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;const supabase=await createClient();const{data:categories,error}=await supabase.from("ProductCategory").select("id,name,slug,description,active").order("name");if(error)throw new Error(`Could not load product categories: ${error.message}`);return <section className="wrap admin-page"><div className="admin-heading"><div><span className="eyebrow">ADMINISTRATION / CATALOG</span><h1>Product categories</h1><p>Manage category names and visibility.</p></div><Link className="button button-outline" href="/admin">← Dashboard</Link></div><AdminCategoryManager categories={categories}/></section>;}
