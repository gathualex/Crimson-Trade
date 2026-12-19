"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { products, referenceLotPrices } from "@/lib/catalog";
import { setCart, useCart } from "@/lib/cart-store";

const cartImages:Record<string,string>={
  "Lot A":"/images/shop/lot-a.png","Lot B":"/images/shop/lot-b.png","Lot C":"/images/shop/lot-c.png",
  "Lot D":"/images/shop/lot-d.png","Lot E":"/images/shop/lot-e.png","Lot F":"/images/shop/lot-f.png",
  "Lot H":"/images/shop/lot-h.png","Lot 2H":"/images/shop/lot-2h.png",
  "Lot P1":"/images/shop/lot-p1.png","Lot P2":"/images/shop/lot-p2.png","Lot P3":"/images/shop/lot-p3.png",
};

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export default function CartPage() {
  const items = useCart();
  const subtotal = items.reduce((sum, item) => {
    const product = products.find((candidate) => candidate.slug === item.slug);
    const price = product ? referenceLotPrices[product.lot] ?? product.price : undefined;
    return sum + (price ?? 0) * item.quantity;
  }, 0);
  const serviceFee = Number((subtotal * 0.049).toFixed(2));
  const estimatedTotal = subtotal + serviceFee;

  function save(next: typeof items) {
    setCart(next);
  }

  return (
    <div className="cart-page-shell">
      <section className="page-hero compact-hero">
        <div className="wrap">
          <span className="eyebrow light-eyebrow">YOUR SELECTION</span>
          <h1>Wholesale inquiry cart.</h1>
          <p>Review lot prices and quantities. Applicable tax and shipping are confirmed for your destination.</p>
        </div>
      </section>
      <section className="wrap cart-page">
        {items.length === 0 ? (
          <div className="empty-state">
            <h2>Your cart is waiting.</h2>
            <p>Explore the catalog and add configurations to your inquiry.</p>
            <Link className="button button-primary" href="/shop">Browse the catalog <ArrowRight size={16}/></Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-products-panel">
              <div className="cart-table-head"><span>Product</span><span>Total</span></div>
              <div className="cart-lines">
                {items.map((entry) => {
                  const product = products.find((candidate) => candidate.slug === entry.slug);
                  if (!product) return null;
                  const price = referenceLotPrices[product.lot] ?? product.price;
                  const lineTotal = price === undefined ? undefined : price * entry.quantity;

                  return (
                    <article className="cart-line" key={entry.slug}>
                      <Image src={cartImages[product.lot]||product.image} width={84} height={84} alt={`Wholesale ${product.lot}`} />
                      <div className="cart-item-info">
                        <span className="eyebrow">{product.lot} · {product.category}</span>
                        <h3>{product.title}</h3>
                        <span className="cart-unit-price">{price === undefined ? "Request pricing" : formatPrice(price)}</span>
                        <p>{product.quantity}</p>
                        <div className="qty-control">
                          <button aria-label="Decrease quantity" onClick={() => save(items.map((item) => item.slug === entry.slug ? { ...item, quantity: Math.max(1, item.quantity - 1) } : item))}><Minus size={14}/></button>
                          <span>{entry.quantity}</span>
                          <button aria-label="Increase quantity" onClick={() => save(items.map((item) => item.slug === entry.slug ? { ...item, quantity: item.quantity + 1 } : item))}><Plus size={14}/></button>
                        </div>
                      </div>
                      <strong className="cart-line-total">{lineTotal === undefined ? "—" : formatPrice(lineTotal)}</strong>
                      <button className="remove-item" aria-label={`Remove ${product.title}`} onClick={() => save(items.filter((item) => item.slug !== entry.slug))}><Trash2 size={17}/></button>
                    </article>
                  );
                })}
              </div>
              <Link className="continue-shopping" href="/shop">← Continue browsing</Link>
            </div>
            <aside className="cart-summary">
              <div className="cart-totals-card">
                <h2>Cart totals</h2>
                <details className="cart-coupon"><summary>Add coupons</summary><p>Share your coupon code with our team when you request a quote.</p></details>
                <div className="summary-row"><span>Subtotal</span><b>{formatPrice(subtotal)}</b></div>
                <div className="summary-row"><span>Service fee</span><b>{formatPrice(serviceFee)}</b></div>
                <div className="summary-row cart-estimated-total"><strong>Estimated total</strong><strong>{formatPrice(estimatedTotal)}</strong></div>
              </div>
              <Link className="button button-primary full-button" href="/checkout">Proceed to Checkout <ArrowRight size={16}/></Link>
              <small>Estimated total excludes applicable tax and shipping, which depend on your destination.</small>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
