"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ReviewProduct = { id: string; slug: string; title: string };

export function ProductReviewForm({
  products,
  reviewedProductIds,
}: {
  products: ReviewProduct[];
  reviewedProductIds: string[];
}) {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const availableProducts = products.filter((product) => !reviewedProductIds.includes(product.id));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setNotice("");

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: fields.get("productId"),
          rating: Number(fields.get("rating")),
          title: fields.get("title"),
          body: fields.get("body"),
        }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t submit your review.");
      form.reset();
      setNotice(result.message || "Thanks for sharing your feedback.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "We couldn’t submit your review.");
    } finally {
      setBusy(false);
    }
  }

  if (!availableProducts.length) {
    return <p className="review-empty">{products.length ? "You’ve reviewed all eligible products." : "Products from your confirmed orders will appear here for review."}</p>;
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <label>Product
        <select name="productId" required defaultValue="">
          <option value="" disabled>Choose a product</option>
          {availableProducts.map((product) => <option key={product.id} value={product.id}>{product.title}</option>)}
        </select>
      </label>
      <label>Rating
        <select name="rating" defaultValue="5">
          <option value="5">5 — Excellent</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Average</option>
          <option value="2">2 — Below average</option>
          <option value="1">1 — Poor</option>
        </select>
      </label>
      <label>Review title<input name="title" minLength={3} maxLength={120} required /></label>
      <label>Your review<textarea name="body" minLength={10} maxLength={2000} rows={4} required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Submitting…" : "Submit review"}</button>
      {notice && <p className="form-notice" role="status">{notice}</p>}
    </form>
  );
}
