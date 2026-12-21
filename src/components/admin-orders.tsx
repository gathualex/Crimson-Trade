"use client";

import { useState } from "react";

type Address = Record<string,string|null>;
type Item = {id:string;lotNumber:string;productName:string;unitPrice:number;quantity:number;lineTotal:number};
type Payment = {provider:string;status:string;verifiedAt:string|null}|null;
type Shipment = {carrier:string|null;trackingNumber:string|null;trackingUrl:string|null}|null;
type Customer = {id:string;name:string|null;email:string}|null;
export type AdminOrder = {
 id:string;orderNumber:string;status:string;currency:string;subtotal:number;tax:number;shipping:number;total:number;
 billingAddress:Address;shippingAddress:Address;deliveryInstructions:string|null;createdAt:string;
 customer:Customer;items:Item[];payment:Payment;shipment:Shipment;
};

const statusOptions=["PENDING","PROCESSING","PAID","COMPLETED","CANCELLED","REFUNDED"];

function addressText(address:Address){
 return [address.name,address.company,address.line1,address.line2,[address.city,address.region,address.postalCode].filter(Boolean).join(", "),address.country].filter(Boolean).join("\n");
}

function formatDate(value:string){
 return new Date(value).toLocaleString("en-US",{timeZone:"UTC"});
}

export function AdminOrders({orders}:{orders:AdminOrder[]}){
 const [openId,setOpenId]=useState<string|null>(null);
 const [statuses,setStatuses]=useState<Record<string,string>>(()=>Object.fromEntries(orders.map(order=>[order.id,order.status])));
 const [notices,setNotices]=useState<Record<string,string>>({});
 const [saving,setSaving]=useState<string|null>(null);

 async function updateStatus(order:AdminOrder,status:string){
  setSaving(order.id);setNotices(current=>({...current,[order.id]: ""}));
  try{
   const response=await fetch(`/api/admin/orders/${order.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
   const result=await response.json() as {error?:string};
   if(!response.ok)throw new Error(result.error||"Could not update status.");
   setStatuses(current=>({...current,[order.id]:status}));
   setNotices(current=>({...current,[order.id]: "Status updated"}));
  }catch(error){setNotices(current=>({...current,[order.id]:error instanceof Error?error.message:"Could not update status."}));}
  finally{setSaving(null);}
 }

 return <div className="admin-orders">
  {orders.map(order=>{
   const open=openId===order.id;
   const status=statuses[order.id]||order.status;
   return <article className={`admin-order-card${open?" is-open":""}`} key={order.id}>
    <button className="admin-order-summary" type="button" aria-expanded={open} onClick={()=>setOpenId(open?null:order.id)}>
     <span><b>{order.orderNumber}</b><small>{formatDate(order.createdAt)}</small></span>
     <span><small>Customer</small><strong>{order.customer?.name||order.customer?.email||"Guest customer"}</strong></span>
     <span><small>Status</small><strong className={`admin-order-status status-${status.toLowerCase()}`}>{status}</strong></span>
     <span><small>Total</small><strong>{order.currency} {order.total.toFixed(2)}</strong></span>
     <i aria-hidden="true">{open?"−":"+"}</i>
    </button>
    {open&&<div className="admin-order-details">
     <div className="admin-order-status-editor">
      <label>Order status
       <select value={status} disabled={saving===order.id} onChange={event=>updateStatus(order,event.target.value)}>
        {statusOptions.map(option=><option value={option} disabled={option==="PAID"||option==="REFUNDED"} key={option}>{option==="PAID"?"Paid · webhook verified":option==="REFUNDED"?"Refunded · gateway action":option}</option>)}
       </select>
      </label>
      {notices[order.id]&&<small role="status">{notices[order.id]}</small>}
     </div>
     <section><h3>Customer</h3><p>{order.customer?.name||"No account name"}<br/>{order.customer?.email||"Guest checkout"}</p></section>
     <section className="admin-order-items"><h3>Order items</h3>{order.items.length?order.items.map(item=><div key={item.id}><span><b>{item.productName}</b><small>{item.lotNumber} · Quantity {item.quantity}</small></span><span><small>{order.currency} {item.unitPrice.toFixed(2)} each</small><b>{order.currency} {item.lineTotal.toFixed(2)}</b></span></div>):<p>No item details available.</p>}</section>
     <section className="admin-order-totals"><h3>Totals</h3><div><span>Subtotal</span><b>{order.currency} {order.subtotal.toFixed(2)}</b></div><div><span>Tax</span><b>{order.currency} {order.tax.toFixed(2)}</b></div><div><span>Shipping</span><b>{order.currency} {order.shipping.toFixed(2)}</b></div><div className="admin-order-total"><span>Total</span><b>{order.currency} {order.total.toFixed(2)}</b></div></section>
     <section><h3>Shipping address</h3><pre>{addressText(order.shippingAddress)||"Not provided"}</pre></section>
     <section><h3>Billing address</h3><pre>{addressText(order.billingAddress)||"Not provided"}</pre></section>
     <section><h3>Payment</h3><p>{order.payment?`${order.payment.provider} · ${order.payment.status}${order.payment.verifiedAt?" · verified":""}`:"No payment record"}</p></section>
     <section><h3>Shipment</h3><p>{order.shipment?( [order.shipment.carrier,order.shipment.trackingNumber].filter(Boolean).join(" · ")||"Shipment record without tracking"):"No shipment record"}</p></section>
     {order.deliveryInstructions&&<section className="admin-order-instructions"><h3>Delivery instructions</h3><p>{order.deliveryInstructions}</p></section>}
    </div>}
   </article>;
  })}
  {!orders.length&&<div className="empty-state"><h2>No orders yet.</h2><p>Orders will appear here after customers submit them.</p></div>}
 </div>;
}
