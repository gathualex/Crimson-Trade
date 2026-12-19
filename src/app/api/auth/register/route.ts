import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { allowRequest } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().min(2).max(160),
  email: z.email(),
  company: z.string().max(160).optional(),
  phone: z.string().max(30).optional(),
  password: z.string().min(12).max(128),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
  if (!await allowRequest(`register:${ip}`, 4, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many account requests. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your details. Use a password with at least 12 characters." }, { status: 400 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const parsedSiteUrl = z.url().safeParse(siteUrl);
  if (!parsedSiteUrl.success || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({
      error: "Account registration requires Supabase Auth to be configured.",
    }, { status: 503 });
  }

  const callbackUrl = new URL("/auth/callback?next=/my-account", parsedSiteUrl.data).toString();
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl,
      data: {
        name: parsed.data.name,
        company: parsed.data.company,
        phone: parsed.data.phone,
      },
    },
  });

  if (error) {
    console.error("Supabase account registration failed", {
      code: error.code,
      status: error.status,
      message: error.message,
    });
    const message = error.message.toLowerCase().includes("email rate limit exceeded")
      ? "We couldn't send a verification email right now. Please try again later."
      : "We couldn't create your account. Please check your details and try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ message: "Check your email for an account verification link." }, { status: 202 });
}
