import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getStoreCategories } from "@/lib/store-catalog";
export const instant=false;
export default async function CategoriesPage(){const categories=await getStoreCategories();return <><section className="page-hero"><div className="wrap"><span className="eyebrow light-eyebrow">PRODUCT CATEGORIES</span><h1>Volume, organized.</h1><p>Explore wholesale formats to find the right starting point for your business.</p></div></section><section className="wrap category-list">{categories.map((c,i)=><Link href={`/product-categories/${c.slug}`} className="category-row" key={c.slug}><span className="category-no">0{i+1}</span><Image src={c.image} width={190} height={130} alt=""/><div><span className="eyebrow">{c.count??0} CONFIGURATIONS</span><h2>{c.name}</h2><p>{c.summary}</p></div><ArrowRight className="row-arrow"/></Link>)}</section></>;}
