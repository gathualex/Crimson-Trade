import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function auth(): Promise<{
  user: { id: string; email: string; name: string | null; role: "CUSTOMER" | "ADMIN" };
} | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return null;
  }

  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const identity = data.user;
  if (error || !identity?.email || !identity.email_confirmed_at) return null;

  const { data: user, error: userError } = await supabase
    .from("User")
    .select("id,email,name,role")
    .eq("supabaseUserId", identity.id)
    .maybeSingle();

  if (userError) {
    throw new Error(`Could not load the Supabase customer profile: ${userError.message}`);
  }
  if (!user || (user.role !== "CUSTOMER" && user.role !== "ADMIN")) return null;

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}
