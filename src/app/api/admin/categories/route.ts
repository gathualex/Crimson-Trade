import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({name:z.string().min(2).max(120),slug:z.string().regex(/^[a-z0-9-]+$/),description:z.string().min(4).max(1000)});
export async function POST(request:Request){const session=await auth();if(session?.user.role!=="ADMIN")return NextResponse.json({error:"Forbidden"},{status:403});const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid category details"},{status:400});const supabase=await createClient();const{data:category,error}=await supabase.from("ProductCategory").insert({id:randomUUID(),...parsed.data}).select("id").single();if(error){console.error("Could not create product category",error.message);return NextResponse.json({error:"Could not create category."},{status:409});}return NextResponse.json({id:category.id},{status:201});}
