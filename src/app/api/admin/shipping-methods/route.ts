import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({name:z.string().min(2).max(120),description:z.string().min(4).max(500),priceCents:z.number().int().nonnegative().nullable(),active:z.boolean().default(true)});
export async function POST(request:Request){const session=await auth();if(session?.user.role!=="ADMIN")return NextResponse.json({error:"Forbidden"},{status:403});const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid shipping method"},{status:400});const data=parsed.data;const supabase=await createClient();const{data:method,error}=await supabase.from("ShippingMethod").insert({id:randomUUID(),name:data.name,description:data.description,price:data.priceCents===null?null:data.priceCents/100,active:data.active}).select("id").single();if(error){console.error("Could not create shipping method",error.message);return NextResponse.json({error:"Could not create shipping method."},{status:409});}return NextResponse.json({id:method.id},{status:201});}
