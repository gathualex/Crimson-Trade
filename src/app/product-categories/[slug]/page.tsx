import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { categories } from "@/lib/catalog";
import { getStoreCategory, getStoreProducts } from "@/lib/store-catalog";
import { ProductGrid } from "@/components/storefront";
export const instant=false;
export function generateStaticParams(){return categories.map(c=>({slug:c.slug}));}
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const [category,allProducts]=await Promise.all([getStoreCategory(slug),getStoreProducts()]);if(!category)notFound();const items=allProducts.filter(p=>p.category===category.name);return <><section className="page-hero"><div className="wrap"><Link className="back-link" href="/product-categories"><ArrowLeft size={14}/> All categories</Link><span className="eyebrow light-eyebrow">WHOLESALE CATEGORY</span><h1>{category.name}</h1><p>{category.summary}</p></div></section><section className="wrap catalog-section"><div className="section-heading"><div><span className="eyebrow">{items.length} CONFIGURATIONS</span><h2>Available lots</h2></div></div><ProductGrid items={items}/></section></>;}
