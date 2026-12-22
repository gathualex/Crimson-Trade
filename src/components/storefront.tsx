"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BadgeCheck, Headset, Menu, MessageCircle, Minus, Moon, Plus, Search, ShoppingBag, Sun, Truck, X } from "lucide-react";
import { dropperPipetteImage, dropperPipetteLots, type Product } from "@/lib/catalog";
import type { PublicSiteSettings } from "@/lib/site-settings";
import { readCart,setCart,useCart } from "@/lib/cart-store";

export function Header({companyName,whatsappNumber="254717779147",signedInUser}:{companyName:string;whatsappNumber?:string;signedInUser?:string}) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const cartCount=useCart().reduce((total,item)=>total+item.quantity,0);

  useEffect(() => {
    const storageKey = "crimson-trade-theme";
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const savedTheme = window.localStorage.getItem(storageKey);

    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      root.setAttribute("data-theme", savedTheme);
      return;
    }

    const applySystemTheme = () => {
      setTheme(media.matches ? "dark" : "light");
      root.removeAttribute("data-theme");
    };

    applySystemTheme();
    media.addEventListener("change", applySystemTheme);
    return () => media.removeEventListener("change", applySystemTheme);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    window.localStorage.setItem("crimson-trade-theme", nextTheme);
  }

  return <>
    <header className="site-header"><div className="wrap header-inner">
      <Link href="/" className="wordmark" aria-label="Hot Deals Minoxidil home"><Image className="wordmark-logo" src="/images/hot-deals-minoxidil-logo.png" width={56} height={56} alt="" /><span>Hot Deals Minoxidil</span></Link>
      <nav className={open ? "nav-links nav-open" : "nav-links"}>
        <Link href="/">Home</Link><Link href="/shop">Shop</Link><Link href="/shipping">Shipping</Link><Link href="/contact-us">Contact Us</Link>
        <div className="nav-mobile"><Link href="/my-account">My account</Link><Link href="/cart">Cart</Link></div>
      </nav>
      <div className="header-actions"><button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-pressed={theme === "dark"} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>{theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}</button><Link className={signedInUser?"header-user-link":"icon-link"} href="/my-account" aria-label={signedInUser?`Signed in as ${signedInUser}`:"My account"}>{signedInUser?<><small>Signed in</small><b>{signedInUser}</b></>: "Account"}</Link><Link className="cart-link" href="/cart" aria-label={`Cart (${cartCount})`}><span className="cart-count-icon"><ShoppingBag size={17}/><span className="cart-count-badge">{cartCount}</span></span> Cart</Link><button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button></div>
    </div></header>
    <div className="business-strip">
      <div className="wrap business-strip-inner">
        <strong>CRIMSONTRENDZ</strong>
        <a className="business-strip-whatsapp-link" href={`https://wa.me/${whatsappNumber.replace(/\D/g,"")}`} target="_blank" rel="noreferrer">
          <svg className="business-strip-whatsapp-icon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 3A13 13 0 0 0 5.1 22.2L3 29l7-2.1A13 13 0 1 0 16 3Z" fill="currentColor" />
            <path d="M12.2 9.2c-.4-.9-.8-.9-1.2-.9h-1c-.3 0-.8.1-1.2.6-.4.5-1.6 1.6-1.6 3.8s1.6 4.4 1.8 4.7c.2.3 3.2 5 7.9 6.8 3.9 1.5 4.7 1.2 5.5 1.1.8-.1 2.6-1.1 3-2.1.4-1 .4-1.9.3-2.1-.1-.2-.4-.3-.9-.6-.5-.2-2.6-1.3-3-1.4-.4-.1-.7-.2-1 .2-.3.4-1.2 1.4-1.5 1.7-.3.3-.6.3-1.1.1-1.3-.5-2.5-1.3-3.5-2.4-.9-.9-1.7-2.1-1.9-2.5-.2-.5 0-.7.2-.9.2-.2.5-.6.7-.8.2-.3.3-.5.4-.8.2-.3.1-.6 0-.8-.1-.2-1-2.5-1.8-3.7Z" fill="#45d84e" />
          </svg>
          <span>WhatsApp us</span>
        </a>
      </div>
    </div>
  </>;
}

export function Footer({settings,year}:{settings:PublicSiteSettings;year:number}) {
  return <footer className="footer">
    <div className="wrap footer-main">
      <div className="footer-brand-column">
        <Link href="/" className="wordmark footer-brand" aria-label={`${settings.companyName} home`}>
          <span className="mark">C</span>
          <span>{settings.companyName.toUpperCase().split(" ")[0]} <b>{settings.companyName.toUpperCase().split(" ").slice(1).join(" ")}</b><small>WHOLESALE DISTRIBUTION</small></span>
        </Link>
        <p>Wholesale supply for qualified retail and business customers.</p>
        <strong className="footer-company-name">CRIMSONTRENDZ</strong>
      </div>
      <div className="footer-link-column">
        <h4>Shop</h4>
        <Link href="/shop">All Products</Link>
        <Link href="/product-categories">Product Categories</Link>
        <Link href="/shipping">Shipping</Link>
        <Link href="/product-authenticity">Product authenticity guide</Link>
      </div>
      <div className="footer-link-column">
        <h4>Customer Service</h4>
        <Link href="/contact-us">Contact Us</Link>
        <Link href="/my-account">My Account</Link>
        <Link href="/cart">Cart</Link>
        <Link href="/checkout">Checkout</Link>
      </div>
    </div>
    <div className="wrap footer-bottom">
      <span>© {year} {settings.companyName}. All rights reserved.</span>
      <a className="footer-whatsapp-link" href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" aria-label="Contact us on WhatsApp">
        <svg className="business-strip-whatsapp-icon" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 3A13 13 0 0 0 5.1 22.2L3 29l7-2.1A13 13 0 1 0 16 3Z" fill="currentColor" />
          <path d="M12.2 9.2c-.4-.9-.8-.9-1.2-.9h-1c-.3 0-.8.1-1.2.6-.4.5-1.6 1.6-1.6 3.8s1.6 4.4 1.8 4.7c.2.3 3.2 5 7.9 6.8 3.9 1.5 4.7 1.2 5.5 1.1.8-.1 2.6-1.1 3-2.1.4-1 .4-1.9.3-2.1-.1-.2-.4-.3-.9-.6-.5-.2-2.6-1.3-3-1.4-.4-.1-.7-.2-1 .2-.3.4-1.2 1.4-1.5 1.7-.3.3-.6.3-1.1.1-1.3-.5-2.5-1.3-3.5-2.4-.9-.9-1.7-2.1-1.9-2.5-.2-.5 0-.7.2-.9.2-.2.5-.6.7-.8.2-.3.3-.5.4-.8.2-.3.1-.6 0-.8-.1-.2-1-2.5-1.8-3.7Z" fill="#45d84e" />
        </svg>
      </a>
    </div>
  </footer>;
}

export function ComplimentaryPipetteOverlay() {
  return (
    <span className="complimentary-pipette-overlay" aria-hidden="true">
      <Image src={dropperPipetteImage} width={100} height={100} alt="" />
      <span>Included</span>
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) { const price=product.price!==undefined&&product.price!==null?new Intl.NumberFormat("en-US",{style:"currency",currency:product.currency||"USD"}).format(product.price):"Request pricing";return <article className="product-card"><Link href={`/product/${product.slug}`} className="product-image"><span className="product-tag">{product.category}</span><Image src={product.image} width={700} height={460} alt={product.title} />{dropperPipetteLots.has(product.lot) && <ComplimentaryPipetteOverlay/>}<span className="image-arrow"><ArrowRight size={18}/></span></Link><div className="product-info"><span className="eyebrow">{product.lot} · {product.quantity}</span><h3><Link href={`/product/${product.slug}`}>{product.title}</Link></h3><p>{product.complimentaryProduct ? `Complimentary product: ${product.complimentaryProduct}` : product.salesEnabled ? "Online purchase enabled" : "Wholesale availability confirmed by inquiry."}</p><div className="product-bottom"><strong>{price}</strong><Link href={`/product/${product.slug}`}>View details <ArrowRight size={14}/></Link></div></div></article> }

export function ProductGrid({ items }: { items: Product[] }) { return <div className="product-grid">{items.map((item) => <ProductCard key={item.slug} product={item}/>)}</div> }

function getShopGroupTitle(category:string){
 const titles:Record<string,string>={
   "Factory Cases":"Kirkland Signature Minoxidil Solution/Liquid – Factory Cases. Exp: 2028/MAY",
   "Foam Factory Skids":"Kirkland Signature Minoxidil Foam – Factory Skids. Exp:2027/ Nov",
   "Bulk Pallets":"Kirkland Signature Minoxidil Solution/Liquid — Bulk Pallets",
 };
 return titles[category]||category;
}

function ShopLotCard({product}:{product:Product}) {
 const amount=product.price??null;
 const perBox=product.pricePerBox??null;
 const price=amount!==null&&amount!==undefined?new Intl.NumberFormat("en-US",{style:"currency",currency:product.currency||"USD"}).format(amount):null;
 const totalBoxes=product.totalBoxes;
 return <article className="shop-lot-card">
   <Link href={`/product/${product.slug}`} className="shop-lot-image"><Image src={product.image} width={300} height={300} alt={`Wholesale ${product.lot} ${product.category.toLowerCase()}`}/>{dropperPipetteLots.has(product.lot) && <ComplimentaryPipetteOverlay/>}</Link>
   <div className="shop-lot-info">
     <span className="shop-lot-number">{product.lot}</span>
     <h3><Link href={`/product/${product.slug}`}>{product.title}</Link></h3>
     {totalBoxes!==undefined&&totalBoxes!==null&&<div className="shop-lot-stats"><div><span>Blue retail boxes</span><b>{totalBoxes}</b></div><div><span>Total month supply</span><b>{totalBoxes*6}</b></div></div>}
     {product.complimentaryProduct&&<p className="shop-lot-complimentary">Complimentary: {product.complimentaryProduct}</p>}
     <div className="shop-lot-price">{price?<>{price}<small> + applicable tax</small>{perBox!==null&&<small> · ${perBox.toFixed(2)} per box</small>}</>:"Request pricing"}</div>
     <AddToCart product={product} label="Add to cart" className="shop-lot-cart" quantityControls/>
   </div>
 </article>;
}

function ShopLotGrid({items}:{items:Product[]}) { return <div className="product-grid shop-lot-grid">{items.map((item)=><ShopLotCard key={item.slug} product={item}/>)}</div>; }

export function ShopGrid({ items }: { items: Product[] }) {
 const [query,setQuery]=useState(""); const [category,setCategory]=useState("All products"); const [sort,setSort]=useState("az");
 const shown=useMemo(()=>{
   const excludedLots=new Set<string>();
   const filtered=items.filter((p)=>!excludedLots.has(p.lot.trim().toLowerCase())&&`${p.title} ${p.lot} ${p.category}`.toLowerCase().includes(query.toLowerCase())&&(category==="All products"||category===p.category));
   if(sort==="featured")filtered.sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured)));
   const compareLots=(a:Product,b:Product)=>{
     if(a.category==="Foam Factory Skids"&&b.category==="Foam Factory Skids"){
       const skidOrder={"Lot H":0,"Lot 2H":1} as Record<string,number>;
       return (skidOrder[a.lot]??99)-(skidOrder[b.lot]??99);
     }
     return a.lot.localeCompare(b.lot,"en",{numeric:true});
   };
   if(sort==="az")filtered.sort(compareLots);
   if(sort==="za")filtered.sort((a,b)=>compareLots(b,a));
   if(sort==="price-asc")filtered.sort((a,b)=>(a.price??Number.POSITIVE_INFINITY)-(b.price??Number.POSITIVE_INFINITY));
   if(sort==="price-desc")filtered.sort((a,b)=>(b.price??-1)-(a.price??-1));
   if(sort==="newest")filtered.sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
   return filtered;
 },[items,query,category,sort]);
 const groups=useMemo(()=>{
   const categoryOrder=["Factory Cases","Foam Factory Skids","Bulk Pallets"];
   const byCategory=new Map<string,Product[]>();
   for(const product of shown){const group=byCategory.get(product.category)||[];group.push(product);byCategory.set(product.category,group);}
   return [...byCategory.entries()].map(([name,products])=>{
     if(name==="Foam Factory Skids"){
       const skidOrder:Record<string,number>={"Lot H":0,"Lot 2H":1};
       products.sort((a,b)=>(skidOrder[a.lot]??99)-(skidOrder[b.lot]??99));
     }
     return [name,products] as [string,Product[]];
   }).sort(([a],[b])=>{
     const aIndex=categoryOrder.indexOf(a);const bIndex=categoryOrder.indexOf(b);
     return (aIndex<0?categoryOrder.length:aIndex)-(bIndex<0?categoryOrder.length:bIndex)||a.localeCompare(b);
   });
 },[shown]);
 return <>
   <div className="shop-tools shop-catalog-tools">
     <label className="search-box"><Search size={18}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search lots, products, categories"/></label>
     <select aria-label="Filter by product category" value={category} onChange={(e)=>setCategory(e.target.value)}><option>All products</option>{[...new Set(items.map(p=>p.category))].map((c)=><option key={c}>{c}</option>)}</select>
     <select aria-label="Sort wholesale lots" value={sort} onChange={(e)=>setSort(e.target.value)}><option value="featured">Featured</option><option value="az">Lot: A to Z</option><option value="za">Lot: Z to A</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="newest">Newest</option></select>
   </div>
   <div className="results-count">{shown.length} wholesale configurations</div>
   {groups.length ? <div className="shop-product-groups">{groups.map(([name,products])=><section className="shop-product-group" data-category={name} key={name}>
     <div className="shop-product-group-heading"><div><span className="eyebrow">WHOLESALE LOTS</span><h2>{getShopGroupTitle(name)}</h2></div></div>
     <ShopLotGrid items={products}/>
   </section>)}</div> : <div className="empty-state"><h3>No matching products</h3><p>Try a different lot number or category.</p></div>}
 </>
}

export function HelpButton({number,message}:{number:string;message:string}) {
  const [open,setOpen]=useState(false);
  const whatsappUrl=`https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  const options=[
    {title:"Contact Sales",description:"Request product or order information",href:"/contact-us",icon:<Headset size={18}/>},
    {title:"Shipping Information",description:"Parcel, freight, pallets and LTL",href:"/shipping",icon:<Truck size={18}/>},
    {title:"Tax-Exempt Orders",description:"Ask about submitting a certificate",href:"/contact-us",icon:<BadgeCheck size={18}/>},
    {title:"WhatsApp Support",description:"Chat with our sales team",href:whatsappUrl,icon:<MessageCircle size={18}/>},
  ];

  return <div className={`help-widget${open?" help-open":""}`} onKeyDown={(event)=>{if(event.key==="Escape")setOpen(false)}}>
    {open&&<section id="help-options-panel" className="help-panel" role="dialog" aria-label="Help and support options">
      <div className="help-panel-heading"><div><span className="eyebrow">CRIMSONTRENDZ SUPPORT</span><h2>How can we help?</h2><p>Choose an option below.</p></div><button type="button" onClick={()=>setOpen(false)} aria-label="Close help options"><X size={18}/></button></div>
      <div className="help-options">{options.map((option)=>{
        const content=<>{option.icon}<span><b>{option.title}</b><small>{option.description}</small></span><ArrowRight size={15} className="help-option-arrow"/></>;
        return option.href.startsWith("http")
          ? <a className="help-option" href={option.href} target="_blank" rel="noreferrer" key={option.title} onClick={()=>setOpen(false)}>{content}</a>
          : <Link className="help-option" href={option.href} key={option.title} onClick={()=>setOpen(false)}>{content}</Link>;
      })}</div>
    </section>}
      <button type="button" className="help-trigger" aria-expanded={open} aria-controls={open ? "help-options-panel" : undefined} onClick={()=>setOpen((value)=>!value)}>
      <span className="help-trigger-icon" aria-hidden="true">?</span><span>{open?"Close":"Need help?"}</span>
    </button>
  </div>;
}

export function AddToCart({ product,label="Add inquiry to cart",className="",quantityControls=false }: { product: Product;label?:string;className?:string;quantityControls?:boolean }) {
  const [added,setAdded]=useState(false);
  const cartQuantity=useCart().find((item)=>item.slug===product.slug)?.quantity??0;

  function changeQuantity(change:number){
    const cart=readCart();
    const existing=cart.find((item)=>item.slug===product.slug);
    if(!existing){
      if(change>0)setCart([...cart,{slug:product.slug,quantity:change}]);
      return;
    }

    const quantity=existing.quantity+change;
    setCart(quantity>0
      ?cart.map((item)=>item.slug===product.slug?{...item,quantity}:item)
      :cart.filter((item)=>item.slug!==product.slug));
  }

  function addToCart(){
    changeQuantity(1);
    setAdded(true);
  }

  if(quantityControls&&cartQuantity>0){
    return <div className="shop-lot-cart-quantity" role="group" aria-label={`${product.lot} quantity in cart`}>
      <button type="button" className="shop-lot-quantity-button" aria-label={`Remove one ${product.lot} from cart`} onClick={()=>changeQuantity(-1)}><Minus size={17}/></button>
      <span className="shop-lot-quantity-count" aria-live="polite"><span>In cart</span><strong>{cartQuantity}</strong></span>
      <button type="button" className="shop-lot-quantity-button" aria-label={`Add one ${product.lot} to cart`} onClick={()=>changeQuantity(1)}><Plus size={17}/></button>
    </div>;
  }

  return <button className={`button button-primary ${className}`} aria-live="polite" onClick={addToCart}>{added&&!quantityControls?"Added to cart":label} <ShoppingBag size={16}/></button>;
}
