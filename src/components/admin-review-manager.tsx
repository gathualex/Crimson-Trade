"use client";

import { useState } from "react";

type Product = { id: string; name: string; slug: string };

export function AdminReviewManager({products}:{products:Product[]}) {
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const form=event.currentTarget;
    const values=new FormData(form);
    try {
      const response=await fetch("/api/admin/reviews",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        productId:String(values.get("productId")),
        reviewerName:String(values.get("reviewerName")),
        rating:Number(values.get("rating")),
        title:String(values.get("title")),
        body:String(values.get("body")),
      })});
      const result=await response.json() as {error?:string};
      if(!response.ok)throw new Error(result.error||"Could not add review.");
      setNotice("Review published.");
      form.reset();
    } catch(error) {
      setNotice(error instanceof Error?error.message:"Could not add review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="admin-review-create">
      <summary>Add a product review</summary>
      <form className="settings-form" onSubmit={submit}>
        <label>Product
          <select name="productId" required defaultValue="">
            <option value="" disabled>Select a product</option>
            {products.map(product=><option value={product.id} key={product.id}>{product.name}</option>)}
          </select>
        </label>
        <label>Reviewer name<input name="reviewerName" required minLength={2} maxLength={120} placeholder="Arbitrary display name"/></label>
        <label>Rating<select name="rating" required defaultValue="5">{[5,4,3,2,1].map(rating=><option value={rating} key={rating}>{rating} stars</option>)}</select></label>
        <label>Review title<input name="title" required minLength={3} maxLength={120}/></label>
        <label className="settings-wide">Review<textarea name="body" required minLength={10} maxLength={2000}/></label>
        <button className="button button-primary" disabled={busy}>{busy?"Publishing…":"Publish review"}</button>
      </form>
      {notice&&<p className="form-notice" role="status">{notice}</p>}
    </details>
  );
}
