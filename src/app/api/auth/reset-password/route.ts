import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ password: z.string().min(12).max(128) });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Use a password with at least 12 characters." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user }, error: sessionError } = await supabase.auth.getUser();
  if (sessionError || !user) return NextResponse.json({ error: "Your reset session is invalid or expired." }, { status: 401 });

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("Supabase password update failed", error.message);
    return NextResponse.json({ error: "Could not update your password. Request a new reset link." }, { status: 400 });
  }

  return NextResponse.json({ message: "Password updated. You can now sign in." });
}
