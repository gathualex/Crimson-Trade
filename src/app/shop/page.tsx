import type { Metadata } from "next";
import { getStoreProducts } from "@/lib/store-catalog";
import { ShopGrid } from "@/components/storefront";
export const metadata: Metadata = { title: "Wholesale Shop" };
export const instant=false;
export default async function ShopPage() {
  const products = await getStoreProducts();
  return <div className="shop-page">
    <section className="shop-page-hero">
      <div className="wrap shop-page-hero-inner">
        <span className="eyebrow">Wholesale Quantities</span>
        <h1>Wholesale Lots Prices</h1>
        <p>Choose from factory-case, factory-skid, and bulk-pallet quantities of Minoxidil. Contact us for current availability, wholesale pricing, and shipping information.</p>
      </div>
    </section>
    <section className="wrap catalog-section shop-catalog-section">
      <ShopGrid items={products}/>
    </section>
  </div>;
}
