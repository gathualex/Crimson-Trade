import Link from "next/link";
import { auth } from "@/auth";
import { AdminProductManager } from "@/components/admin-product-manager";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminProducts() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  const [productsResult, categoriesResult, inventoryResult] = await Promise.all([
    supabase.from("Product").select("id,name,slug,lotNumber,categoryId,unitLabel,description,price,pricePerBox,totalBoxes,complimentaryProduct,active,salesEnabled,verifiedInventory,restrictedCountries,createdAt").order("createdAt", { ascending: false }),
    supabase.from("ProductCategory").select("id,name").eq("active", true).order("name"),
    supabase.from("Inventory").select("productId,quantity"),
  ]);
  if (productsResult.error) throw new Error(`Could not load products: ${productsResult.error.message}`);
  if (categoriesResult.error) throw new Error(`Could not load product categories: ${categoriesResult.error.message}`);
  if (inventoryResult.error) throw new Error(`Could not load product inventory: ${inventoryResult.error.message}`);

  const categoriesById = new Map(categoriesResult.data.map((category) => [category.id, category.name]));
  const stockByProduct = new Map(inventoryResult.data.map((record) => [record.productId, record.quantity]));
  const products = productsResult.data.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    lotNumber: product.lotNumber,
    categoryName: categoriesById.get(product.categoryId) || "Uncategorized",
    unitLabel: product.unitLabel,
    description: product.description,
    priceCents: product.price === null ? null : Math.round(Number(product.price) * 100),
    pricePerBoxCents: product.pricePerBox === null ? null : Math.round(Number(product.pricePerBox) * 100),
    totalBoxes: product.totalBoxes,
    complimentaryProduct: product.complimentaryProduct,
    active: product.active,
    salesEnabled: product.salesEnabled,
    verifiedInventory: product.verifiedInventory,
    stock: stockByProduct.get(product.id) || 0,
    restrictedCountries: product.restrictedCountries,
  }));

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / CATALOG</span><h1>Products</h1><p>Manage catalog details, pricing, verified stock and destination restrictions.</p></div>
        <Link className="button button-outline" href="/admin">← Dashboard</Link>
      </div>
      <AdminProductManager products={products} categories={categoriesResult.data} />
    </section>
  );
}
