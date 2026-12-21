"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CreditCard, PackageCheck, ShoppingBag, Truck } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { useCart } from "@/lib/cart-store";

export function CheckoutOrderSummary({ paymentEnabled, products }: { paymentEnabled: boolean; products: Product[] }) {
  const cart = useCart();
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <aside className="checkout-aside checkout-summary" aria-labelledby="checkout-summary-title">
      <div className="checkout-summary-heading">
        <div>
          <span className="eyebrow">YOUR ORDER</span>
          <h2 id="checkout-summary-title">Order summary</h2>
        </div>
        <Link href="/cart" aria-label="Edit your cart">Edit</Link>
      </div>

      {cart.length ? (
        <ul className="checkout-summary-items">
          {cart.map((item) => {
            const product = products.find((candidate) => candidate.slug === item.slug);
            return (
              <li key={item.slug}>
                <Image
                  src={product?.image || "/images/cases.svg"}
                  width={64}
                  height={64}
                  alt=""
                />
                <div className="checkout-summary-product">
                  <span>{product?.lot || item.slug}</span>
                  <strong>{product?.title || item.slug}</strong>
                  <small>{product?.quantity || "Wholesale lot"}{product?.totalBoxes ? ` · ${product.totalBoxes} boxes` : ""}</small>
                </div>
                <span className="checkout-summary-quantity">×{item.quantity}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="checkout-summary-empty">
          <ShoppingBag size={21} />
          <p>Your cart is empty.</p>
          <Link href="/shop">Browse products <ArrowRight size={14} /></Link>
        </div>
      )}

      <div className="checkout-summary-count">
        <span>{cart.length} {cart.length === 1 ? "product" : "products"}</span>
        <span>{itemCount} {itemCount === 1 ? "lot" : "lots"}</span>
      </div>

      <div className="checkout-summary-details">
        <p><PackageCheck size={17} /><span>Prices and stock are checked when you place the order.</span></p>
        <p><Truck size={17} /><span>Shipping is confirmed for your delivery address.</span></p>
        <p><CreditCard size={17} /><span>{paymentEnabled ? "Payment happens securely on the next step." : "No payment is collected today."}</span></p>
      </div>

      <Link className="checkout-summary-continue" href="/shop">
        Continue shopping <ArrowRight size={15} />
      </Link>
    </aside>
  );
}
