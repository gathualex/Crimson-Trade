import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { allowRequest } from "@/lib/rate-limit";

const message = "If the account exists, a password reset link will be sent.";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
  if (!await allowRequest(`password-reset:${ip}`, 4, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = z.object({ email: z.email() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const parsedSiteUrl = siteUrl ? z.url().safeParse(siteUrl) : null;
  if (!parsedSiteUrl?.success || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({ error: "Password recovery is not configured." }, { status: 503 });
  }

  const redirectTo = new URL("/auth/callback?next=/my-account/reset-password", parsedSiteUrl.data).toString();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email.toLowerCase(), { redirectTo });
  if (error) {
    console.error("Supabase password reset email failed", error.message);
    return NextResponse.json({ error: "Password reset email could not be sent. Try again later." }, { status: 503 });
  }

  return NextResponse.json({ message }, { status: 202 });
}
