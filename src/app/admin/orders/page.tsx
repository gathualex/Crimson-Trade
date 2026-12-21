import Link from "next/link";
import { auth } from "@/auth";
import { AdminOrders, type AdminOrder } from "@/components/admin-orders";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminOrdersPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return <section className="wrap admin-page"><h1>Administrator access required</h1><Link href="/my-account">Sign in →</Link></section>;
  }

  const supabase = await createClient();
  const {data:orders,error:orderError}=await supabase
    .from("Order")
    .select("id,orderNumber,userId,status,currency,subtotal,tax,shipping,total,billingAddress,shippingAddress,deliveryInstructions,createdAt")
    .order("createdAt",{ascending:false})
    .limit(100);
  if(orderError)throw new Error(`Could not load orders: ${orderError.message}`);

  const orderIds=orders.map(order=>order.id);
  const userIds=[...new Set(orders.map(order=>order.userId).filter((id):id is string=>Boolean(id)))];
  const [usersResult,itemsResult,shipmentsResult,paymentsResult]=await Promise.all([
    userIds.length?supabase.from("User").select("id,name,email").in("id",userIds):Promise.resolve({data:[],error:null}),
    orderIds.length?supabase.from("OrderItem").select("id,orderId,lotNumber,productName,unitPrice,quantity,lineTotal").in("orderId",orderIds):Promise.resolve({data:[],error:null}),
    orderIds.length?supabase.from("Shipment").select("orderId,carrier,trackingNumber,trackingUrl").in("orderId",orderIds):Promise.resolve({data:[],error:null}),
    orderIds.length?supabase.from("Payment").select("orderId,provider,status,verifiedAt").in("orderId",orderIds):Promise.resolve({data:[],error:null}),
  ]);
  if(usersResult.error)throw new Error(`Could not load customer accounts for orders: ${usersResult.error.message}`);
  if(itemsResult.error)throw new Error(`Could not load order items: ${itemsResult.error.message}`);
  if(shipmentsResult.error)throw new Error(`Could not load shipments: ${shipmentsResult.error.message}`);
  if(paymentsResult.error)throw new Error(`Could not load payment status: ${paymentsResult.error.message}`);

  const usersById=new Map(usersResult.data.map(user=>[user.id,user]));
  const itemsByOrder=new Map<string,typeof itemsResult.data>();
  for(const item of itemsResult.data){const items=itemsByOrder.get(item.orderId)??[];items.push(item);itemsByOrder.set(item.orderId,items);}
  const shipmentsByOrder=new Map(shipmentsResult.data.map(shipment=>[shipment.orderId,shipment]));
  const paymentsByOrder=new Map(paymentsResult.data.map(payment=>[payment.orderId,payment]));

  const adminOrders:AdminOrder[]=orders.map(order=>{
    const customer=order.userId?usersById.get(order.userId)??null:null;
    const shipment=shipmentsByOrder.get(order.id);
    const payment=paymentsByOrder.get(order.id);
    return {
      id:order.id,
      orderNumber:order.orderNumber,
      status:order.status,
      currency:order.currency,
      subtotal:Number(order.subtotal),
      tax:Number(order.tax),
      shipping:Number(order.shipping),
      total:Number(order.total),
      billingAddress:(order.billingAddress??{}) as Record<string,string|null>,
      shippingAddress:(order.shippingAddress??{}) as Record<string,string|null>,
      deliveryInstructions:order.deliveryInstructions,
      createdAt:order.createdAt,
      customer:customer?{id:customer.id,name:customer.name,email:customer.email}:null,
      items:(itemsByOrder.get(order.id)??[]).map(item=>({id:item.id,lotNumber:item.lotNumber,productName:item.productName,unitPrice:Number(item.unitPrice),quantity:item.quantity,lineTotal:Number(item.lineTotal)})),
      payment:payment?{provider:payment.provider,status:payment.status,verifiedAt:payment.verifiedAt}:null,
      shipment:shipment?{carrier:shipment.carrier,trackingNumber:shipment.trackingNumber,trackingUrl:shipment.trackingUrl}:null,
    };
  });

  return (
    <section className="wrap admin-page">
      <div className="admin-heading">
        <div><span className="eyebrow">ADMINISTRATION / FULFILLMENT</span><h1>Orders</h1><p>Review order particulars, customer details, fulfillment, payment, and update status.</p></div>
        <Link className="button button-outline" href="/admin">← Dashboard</Link>
      </div>
      <AdminOrders orders={adminOrders}/>
    </section>
  );
}
