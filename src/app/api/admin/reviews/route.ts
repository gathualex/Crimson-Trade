import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  productId: z.string().min(1),
  reviewerName: z.string().trim().min(2).max(120),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "You don’t have permission to add reviews." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid review details." }, { status: 400 });
  }

  const supabase = await createClient();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const { data: review, error } = await supabase
    .from("ProductReview")
    .insert({
      id,
      productId: parsed.data.productId,
      userId: session.user.id,
      reviewerName: parsed.data.reviewerName,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      status: "APPROVED",
      createdAt: now,
      updatedAt: now,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Could not create administrator review", error.message);
    return NextResponse.json({ error: "Could not add the review." }, { status: 500 });
  }

  return NextResponse.json({ id: review.id, created: true }, { status: 201 });
}
