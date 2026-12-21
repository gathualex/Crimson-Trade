"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getSafeRedirectPath } from "@/lib/safe-redirect";
import { PasswordVisibilityInput } from "@/components/password-visibility-input";

export function AccountLoginForm() {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setNotice("");
    setBusy(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: String(formData.get("email") || "").trim().toLowerCase(),
        password: String(formData.get("password") || ""),
      });
      if (error) {
        setNotice(error.code === "email_not_confirmed"
          ? "Verify your email before signing in."
          : "Could not sign in. Check your email and password.");
        return;
      }

      router.replace(getSafeRedirectPath(searchParams.get("next")));
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setNotice("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getSafeRedirectPath(searchParams.get("next")))}`,
        },
      });
      if (error) setNotice("Could not start Google sign-in. Check the Supabase provider configuration.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not start Google sign-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="login-form" onSubmit={submit}>
        <label>Email address *<input type="email" name="email" autoComplete="email" required /></label>
        <label>Password *<PasswordVisibilityInput name="password" autoComplete="current-password" required /></label>
        <div className="account-login-meta"><Link href="/my-account/forgot-password">Forgot password?</Link></div>
        <button className="button button-primary" disabled={busy}>
          {busy ? "Working…" : "Sign in to your account"}
        </button>
      </form>
      {process.env.NEXT_PUBLIC_SUPABASE_GOOGLE_ENABLED === "true" && (
        <button className="button button-outline account-google-button" onClick={signInWithGoogle} disabled={busy}>
          Continue with Google
        </button>
      )}
      {(notice || searchParams.get("authError") === "callback") && (
        <p className="form-notice" role="status">
          {notice || "Sign-in link is invalid or has expired. Try again."}
        </p>
      )}
    </>
  );
}

export function AccountSignOutButton() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const router = useRouter();

  async function signOut() {
    setBusy(true);
    setNotice("");
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      router.replace("/my-account");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign out. Please try again.");
      setBusy(false);
    }
  }

  return <>
    <button className="button button-outline" onClick={signOut} disabled={busy}>
      {busy ? "Working…" : "Sign out"}
    </button>
    {notice && <p className="form-notice" role="status">{notice}</p>}
  </>;
}
