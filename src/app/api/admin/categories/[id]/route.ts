import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({name:z.string().min(2).max(120).optional(),description:z.string().min(4).max(1000).optional(),active:z.boolean().optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){const session=await auth();if(session?.user.role!=="ADMIN")return NextResponse.json({error:"Forbidden"},{status:403});const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid category update"},{status:400});const {id}=await params;const supabase=await createClient();const{data:category,error}=await supabase.from("ProductCategory").update(parsed.data).eq("id",id).select("id").maybeSingle();if(error){console.error("Could not update product category",error.message);return NextResponse.json({error:"Could not update category."},{status:409});}if(!category)return NextResponse.json({error:"Category not found."},{status:404});return NextResponse.json({id:category.id,updated:true});}
