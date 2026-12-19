import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null
    && ["signup", "invite", "magiclink", "recovery", "email_change", "email"].includes(value);
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type");
  const requestedPath = requestUrl.searchParams.get("next") || "/my-account";
  const destination = new URL(requestedPath, requestUrl.origin);
  const safePath = requestedPath.startsWith("/")
    && !requestedPath.startsWith("//")
    && destination.origin === requestUrl.origin
    ? `${destination.pathname}${destination.search}${destination.hash}`
    : "/my-account";

  const supabase = await createClient();
  let error: { message: string } | null = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && isEmailOtpType(otpType)) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType }));
  } else {
    return NextResponse.redirect(new URL("/my-account?authError=callback", requestUrl.origin));
  }

  if (error) {
    console.error("Supabase authentication callback failed", error.message);
    return NextResponse.redirect(new URL("/my-account?authError=callback", requestUrl.origin));
  }

  return NextResponse.redirect(new URL(safePath, requestUrl.origin));
}
