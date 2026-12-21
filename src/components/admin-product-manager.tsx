"use client";

import { useState } from "react";

type Category={id:string;name:string};
type ProductRecord={id:string;name:string;slug:string;lotNumber:string;categoryName:string;unitLabel:string;description:string;priceCents:number|null;pricePerBoxCents:number|null;totalBoxes:number|null;complimentaryProduct:string|null;active:boolean;salesEnabled:boolean;verifiedInventory:boolean;stock:number;restrictedCountries:string[]};

function compareProductsAscending(a:ProductRecord,b:ProductRecord){
  const aQuantity=Number.parseInt(a.unitLabel,10);
  const bQuantity=Number.parseInt(b.unitLabel,10);
  const aHasQuantity=/^\s*\d+/.test(a.unitLabel)&&Number.isFinite(aQuantity);
  const bHasQuantity=/^\s*\d+/.test(b.unitLabel)&&Number.isFinite(bQuantity);
  if(aHasQuantity&&bHasQuantity&&aQuantity!==bQuantity)return aQuantity-bQuantity;
  if(aHasQuantity!==bHasQuantity)return aHasQuantity?-1:1;
  return a.lotNumber.localeCompare(b.lotNumber,"en",{numeric:true,sensitivity:"base"})||a.name.localeCompare(b.name,"en",{sensitivity:"base"});
}

function groupProductsByCategory(products:ProductRecord[]){
  const categories=new Map<string,ProductRecord[]>();
  for(const product of products){
    const categoryProducts=categories.get(product.categoryName)??[];
    categoryProducts.push(product);
    categories.set(product.categoryName,categoryProducts);
  }
  return [...categories.entries()].sort(([a],[b])=>{
    if(a==="Uncategorized")return 1;
    if(b==="Uncategorized")return -1;
    return a.localeCompare(b,"en",{sensitivity:"base"});
  }).map(([categoryName,categoryProducts])=>({
    categoryName,
    id:`product-category-${categoryName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}`,
    products:categoryProducts.sort(compareProductsAscending),
  }));
}

export function AdminProductManager({products,categories}:{products:ProductRecord[];categories:Category[]}){
  const[list,setList]=useState(products);
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  const[expandedId,setExpandedId]=useState<string|null>(null);
  const productGroups=groupProductsByCategory(list);

  async function save(event:React.FormEvent<HTMLFormElement>,product:ProductRecord){
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form=new FormData(event.currentTarget);
    const price=String(form.get("price"));
    const pricePerBox=String(form.get("pricePerBox"));
    const totalBoxes=String(form.get("totalBoxes"));
    const data={
      name:String(form.get("name")),unitLabel:String(form.get("unitLabel")),description:String(form.get("description")),
      priceCents:price?Math.round(Number(price)*100):null,pricePerBoxCents:pricePerBox?Math.round(Number(pricePerBox)*100):null,
      totalBoxes:totalBoxes?Number(totalBoxes):null,complimentaryProduct:String(form.get("complimentaryProduct")).trim()||null,
      stock:Number(form.get("stock")),active:form.get("active")==="on",verifiedInventory:form.get("verifiedInventory")==="on",
      salesEnabled:form.get("salesEnabled")==="on",restrictedCountries:String(form.get("restrictedCountries")).split(",").map(value=>value.trim().toUpperCase()).filter(Boolean),
    };
    try{
      const response=await fetch(`/api/admin/products/${product.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      const result=await response.json() as {error?:string};
      if(!response.ok)throw new Error(result.error||"Could not save product.");
      setList(current=>current.map(item=>item.id===product.id?{...item,...data,description:data.description,complimentaryProduct:data.complimentaryProduct,priceCents:data.priceCents,pricePerBoxCents:data.pricePerBoxCents}:item));
      setExpandedId(null);
      setMessage(`${product.lotNumber} saved.`);
    }catch(error){
      setMessage(error instanceof Error?error.message:"Could not save.");
    }finally{
      setBusy(false);
    }
  }

  async function create(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    const form=event.currentTarget;const values=new FormData(form);
    const price=String(values.get("price"));const pricePerBox=String(values.get("pricePerBox"));const totalBoxes=String(values.get("totalBoxes"));
    const data={name:String(values.get("name")),slug:String(values.get("slug")),lotNumber:String(values.get("lotNumber")),categoryId:String(values.get("categoryId")),description:String(values.get("description")),unitLabel:String(values.get("unitLabel")),priceCents:price?Math.round(Number(price)*100):null,pricePerBoxCents:pricePerBox?Math.round(Number(pricePerBox)*100):null,totalBoxes:totalBoxes?Number(totalBoxes):null,complimentaryProduct:String(values.get("complimentaryProduct")).trim()||null,active:false,salesEnabled:false,restrictedCountries:String(values.get("restrictedCountries")).split(",").map(value=>value.trim().toUpperCase()).filter(Boolean)};
    try{
      const response=await fetch("/api/admin/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      const result=await response.json() as {error?:string};
      if(!response.ok)throw new Error(result.error||"Could not create product.");
      setMessage("Product created hidden. Refresh the page to edit and verify it.");
      form.reset();
    }catch(error){setMessage(error instanceof Error?error.message:"Could not create product.");}finally{setBusy(false);}
  }

  return <div className="product-admin">
    <details className="create-product">
      <summary>Create a catalog product</summary>
      <form className="settings-form" onSubmit={create}>
        <label>Product name<input name="name" required minLength={2}/></label>
        <label>Slug<input name="slug" pattern="[a-z0-9-]+" required/></label>
        <label>Lot number<input name="lotNumber" required/></label>
        <label>Category<select name="categoryId" required defaultValue=""><option value="" disabled>Select category</option>{categories.map(category=><option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <label>Quantity per lot<input name="unitLabel" required placeholder="1 Factory Case"/></label>
        <label>Total lot price<input type="number" name="price" min="0" step="0.01"/></label>
        <label>Price per box<input type="number" name="pricePerBox" min="0" step="0.01"/></label>
        <label>Total boxes<input type="number" name="totalBoxes" min="0" step="1"/></label>
        <label>Complimentary product<input name="complimentaryProduct" maxLength={200}/></label>
        <label className="settings-wide">Restricted country codes<input name="restrictedCountries" placeholder="Comma-separated ISO codes"/></label>
        <label className="settings-wide">Description<textarea name="description" required minLength={10}/></label>
        <button className="button button-primary" disabled={busy}>Create product</button>
      </form>
    </details>
    <div className="product-admin-overview">
      <div><span className="eyebrow">CATALOG ORGANIZATION</span><p>{list.length} products across {productGroups.length} categories, ordered by lot quantity.</p></div>
      <nav className="product-category-nav" aria-label="Product categories">{productGroups.map(group=><a href={`#${group.id}`} key={group.id}>{group.categoryName}<span>{group.products.length}</span></a>)}</nav>
    </div>
    {productGroups.map(group=>(
      <section className="product-admin-category" id={group.id} key={group.id}>
        <div className="product-admin-category-heading"><div><span className="eyebrow">PRODUCT CATEGORY</span><h2>{group.categoryName}</h2></div><span>{group.products.length} {group.products.length===1?"product":"products"}</span></div>
        <div className="admin-list">
          {group.products.map(product=>{
            const expanded=expandedId===product.id;
            return <article className={`product-admin-card${expanded?" is-expanded":" is-minimized"}`} key={product.id}>
              <div className="product-admin-card-summary">
                <div><span className="eyebrow">{product.lotNumber} · {product.categoryName}</span><h2>{product.name}</h2><p>{product.unitLabel}{product.complimentaryProduct?` · ${product.complimentaryProduct}`:""}</p></div>
                <button className="button button-outline" type="button" aria-expanded={expanded} onClick={()=>setExpandedId(expanded?null:product.id)}>{expanded?"Minimize":"View & edit"}</button>
              </div>
              {expanded&&<form onSubmit={event=>save(event,product)}>
                <div className="record-meta"><div><span className="eyebrow">EDITING {product.lotNumber}</span><h2>{product.name}</h2></div><button className="button button-primary" disabled={busy}>{busy?"Saving…":"Save product"}</button></div>
                <div className="product-admin-fields">
                  <label>Name<input name="name" defaultValue={product.name}/></label>
                  <label>Quantity per lot<input name="unitLabel" defaultValue={product.unitLabel}/></label>
                  <label>Total lot price<input type="number" min="0" step="0.01" name="price" defaultValue={product.priceCents===null?"":product.priceCents/100}/></label>
                  <label>Price per box<input type="number" min="0" step="0.01" name="pricePerBox" defaultValue={product.pricePerBoxCents===null?"":product.pricePerBoxCents/100}/></label>
                  <label>Total boxes<input type="number" min="0" step="1" name="totalBoxes" defaultValue={product.totalBoxes??""}/></label>
                  <label>Complimentary product<input name="complimentaryProduct" defaultValue={product.complimentaryProduct??""}/></label>
                  <label>Stock<input type="number" min="0" step="1" name="stock" defaultValue={product.stock}/></label>
                  <label className="settings-wide">Description<textarea name="description" defaultValue={product.description}/></label>
                  <label className="settings-wide">Restricted country codes<input name="restrictedCountries" defaultValue={product.restrictedCountries.join(", ")}/></label>
                </div>
                <div className="product-admin-flags">
                  <label><input name="active" type="checkbox" defaultChecked={product.active}/> Visible in catalog</label>
                  <label><input name="verifiedInventory" type="checkbox" defaultChecked={product.verifiedInventory}/> Price and inventory verified</label>
                  <label><input name="salesEnabled" type="checkbox" defaultChecked={product.salesEnabled}/> Enable online sales</label>
                </div>
                <p className="product-admin-note">Online sales require an active product, verified price and stock. Confirm product distribution laws and destination restrictions before enabling.</p>
              </form>}
            </article>;
          })}
        </div>
      </section>
    ))}
    {message&&<p className="form-notice" role="status">{message}</p>}
  </div>;
}
