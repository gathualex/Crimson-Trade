import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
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

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL
    || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || !process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({
      error: "Account creation is temporarily unavailable. Please try again later.",
    }, { status: 503 });
  }

  const email = parsed.data.email.toLowerCase();
  const { error } = await createAdminClient().auth.admin.createUser({
    email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      name: parsed.data.name,
      company: parsed.data.company,
      phone: parsed.data.phone,
    },
  });

  if (error) {
    console.error("Supabase account registration failed", {
      code: error.code,
      status: error.status,
    });
    return NextResponse.json({
      error: "We couldn't create your account. Check your details or sign in if you already have an account.",
    }, { status: 400 });
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });
  if (signInError) {
    console.error("New Supabase account could not be signed in automatically", {
      code: signInError.code,
      status: signInError.status,
    });
    return NextResponse.json({
      error: "Your account was created, but automatic sign-in didn't complete. Please sign in with your new credentials.",
    }, { status: 500 });
  }

  return NextResponse.json({ message: "Account created. Redirecting to your account." }, { status: 201 });
}
