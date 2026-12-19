import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "You don’t have permission to change this review." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid review status." }, { status: 400 });
  }

  const { id } = await params;
  const supabase = await createClient();
  const { data: review, error } = await supabase
    .from("ProductReview")
    .update({ status: parsed.data.status, updatedAt: new Date().toISOString() })
    .eq("id", id)
    .select("id,status")
    .maybeSingle();

  if (error) {
    console.error("Could not update product review", error.message);
    return NextResponse.json({ error: "We couldn’t update this review." }, { status: 500 });
  }
  if (!review) {
    return NextResponse.json({ error: "This review could not be found." }, { status: 404 });
  }

  return NextResponse.json(review);
}
