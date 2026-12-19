import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";

const schema=z.object({status:z.enum(["PENDING","PROCESSING","PAID","COMPLETED","CANCELLED"]),carrier:z.string().max(100).optional(),trackingNumber:z.string().max(200).optional(),trackingUrl:z.url().optional()});

export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
  const session=await auth();
  if(session?.user.role!=="ADMIN")return NextResponse.json({error:"Forbidden"},{status:403});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Invalid order update"},{status:400});
  const {id}=await params;
  const {carrier,trackingNumber,trackingUrl,status}=parsed.data;
  const supabase=await createClient();
  const {data:current,error:orderError}=await supabase.from("Order").select("id,status").eq("id",id).maybeSingle();
  if(orderError)return NextResponse.json({error:"Could not load order."},{status:500});
  if(!current)return NextResponse.json({error:"Order not found."},{status:404});
  const {data:payments,error:paymentError}=await supabase.from("Payment").select("status,verifiedAt").eq("orderId",id);
  if(paymentError)return NextResponse.json({error:"Could not verify order payment."},{status:500});
  if(status==="PAID"&&!payments.some(payment=>payment.status==="PAID"&&payment.verifiedAt))return NextResponse.json({error:"Payment status can only be marked paid after the provider webhook is verified."},{status:409});
  if(status==="PROCESSING"&&current.status!=="PAID"&&current.status!=="PROCESSING")return NextResponse.json({error:"An order can enter fulfillment only after payment is verified."},{status:409});
  if(status==="COMPLETED"&&current.status!=="PAID"&&current.status!=="PROCESSING"&&current.status!=="COMPLETED")return NextResponse.json({error:"Only paid orders can be completed."},{status:409});
  if(status==="CANCELLED"&&current.status!=="PENDING"&&current.status!=="CANCELLED")return NextResponse.json({error:"Only pending orders can be cancelled here."},{status:409});
  const {data:updated,error}=await supabase.rpc("admin_update_order",{p_order_id:id,p_status:status,p_carrier:carrier??null,p_tracking_number:trackingNumber??null,p_tracking_url:trackingUrl??null});
  if(error){console.error("Could not update order",error.message);return NextResponse.json({error:"Could not update order."},{status:409});}
  if(!updated)return NextResponse.json({error:"Order not found."},{status:404});
  return NextResponse.json({id:updated,status});
}
