"use client";

import { useState } from "react";

type Address = Record<string, string | null>;

export type CustomerOrder = {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  billingAddress: Address;
  shippingAddress: Address;
  deliveryInstructions: string | null;
  createdAt: string;
};

export type CustomerOrderItem = {
  orderId: string;
  id: string;
  lotNumber: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

function formatAddress(address: Address) {
  return [
    address.name,
    address.company,
    address.line1,
    address.line2,
    [address.city, address.region, address.postalCode].filter(Boolean).join(", "),
    address.country,
  ].filter(Boolean).join("\n");
}

function formatDate(value:string){
  return new Date(value).toLocaleDateString("en-US",{timeZone:"UTC"});
}

export function CustomerOrderHistory({orders,items}: {orders: CustomerOrder[]; items: CustomerOrderItem[]}) {
  const [openOrderId,setOpenOrderId]=useState<string|null>(null);

  if (!orders.length) return <p className="account-empty">No orders are associated with your account yet.</p>;

  return (
    <div className="customer-order-history">
      {orders.map((order)=>{
        const orderItems=items.filter((item)=>item.orderId===order.id);
        const open=openOrderId===order.id;
        return (
          <article className={`customer-order${open?" is-open":""}`} key={order.id}>
            <button className="customer-order-summary" type="button" aria-expanded={open} onClick={()=>setOpenOrderId(open?null:order.id)}>
              <span>{order.orderNumber}<small>{formatDate(order.createdAt)}</small></span>
              <b>{order.status}</b>
              <strong>{order.currency} {order.total.toFixed(2)}</strong>
              <span className="customer-order-toggle" aria-hidden="true">{open?"−":"+"}</span>
            </button>
            {open && (
              <div className="customer-order-details">
                <div className="customer-order-items">
                  <h3>Items</h3>
                  {orderItems.length ? orderItems.map((item)=>(
                    <div className="customer-order-item" key={item.id}>
                      <div><b>{item.productName}</b><span>{item.lotNumber} · Qty {item.quantity}</span></div>
                      <div><span>{order.currency} {item.unitPrice.toFixed(2)} each</span><strong>{order.currency} {item.lineTotal.toFixed(2)}</strong></div>
                    </div>
                  )):<p>No item details are available for this order.</p>}
                </div>
                <div className="customer-order-totals">
                  <div><span>Subtotal</span><b>{order.currency} {order.subtotal.toFixed(2)}</b></div>
                  <div><span>Tax</span><b>{order.currency} {order.tax.toFixed(2)}</b></div>
                  <div><span>Shipping</span><b>{order.currency} {order.shipping.toFixed(2)}</b></div>
                  <div className="customer-order-total"><span>Total</span><b>{order.currency} {order.total.toFixed(2)}</b></div>
                </div>
                <div className="customer-order-addresses">
                  <div><h3>Shipping address</h3><pre>{formatAddress(order.shippingAddress)||"Not provided"}</pre></div>
                  <div><h3>Billing address</h3><pre>{formatAddress(order.billingAddress)||"Not provided"}</pre></div>
                </div>
                {order.deliveryInstructions && <div className="customer-order-instructions"><h3>Delivery instructions</h3><p>{order.deliveryInstructions}</p></div>}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
