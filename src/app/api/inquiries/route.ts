import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import { allowRequest } from "@/lib/rate-limit";
import { notifyAdministratorOfInquiry } from "@/lib/email/notifications";

const inquirySchema = z.object({
  type: z.string().min(2),
  category: z.string().optional(),
  product: z.string().optional(),
  name: z.string().min(2),
  company: z.string().optional(),
  email: z.email(),
  phone: z.string().optional(),
  estimatedQuantity: z.string().optional(),
  message: z.string().min(10),
  privacyConsent: z.boolean().refine((value) => value),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "Cross-origin submission rejected." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Please sign in or create an account before sending an inquiry." }, { status: 401 });
  }

  if (!await allowRequest(`inquiry:${session.user.id}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many inquiries. Please try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check the required fields and try again." }, { status: 400 });
  try {
    const supabase = await createClient();
    const inquiry = {
      id: randomUUID(),
      ...parsed.data,
      name: session.user.name || parsed.data.name,
      email: session.user.email.toLowerCase(),
      userId: session.user.id,
    };
    const { error } = await supabase
      .from("Inquiry")
      .insert(inquiry);

    if (error) {
      console.error("Supabase inquiry insert failed", error.message);
      return NextResponse.json({ error: "We could not save your inquiry. Please email sales@crimsontrade.com." }, { status: 503 });
    }

    try {
      await notifyAdministratorOfInquiry(inquiry);
    } catch (error) {
      console.error("Inquiry email notification failed", error);
    }

    return NextResponse.json({ id: inquiry.id, message: "Thank you. Your inquiry has been received." }, { status: 201 });
  } catch (error) {
    console.error("Could not save wholesale inquiry", error);
    return NextResponse.json({ error: "We could not save your inquiry. Please email sales@crimsontrade.com." }, { status: 503 });
  }
}
