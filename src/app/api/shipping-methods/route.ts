import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function GET(){const supabase=await createClient();const{data:methods,error}=await supabase.from("ShippingMethod").select("id,name,description,price").eq("active",true).not("price","is",null).order("name");if(error){console.error("Could not load shipping methods",error.message);return NextResponse.json({error:"Could not load shipping methods."},{status:503});}return NextResponse.json({methods:methods.map(method=>({...method,price:Number(method.price)}))});}
