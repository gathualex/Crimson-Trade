"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordVisibilityInput } from "@/components/password-visibility-input";

type Mode = "register" | "forgot" | "reset";

const messages = {
  register: { title: "Create a customer account", button: "Create account" },
  forgot: { title: "Reset your password", button: "Send reset link" },
  reset: { title: "Choose a new password", button: "Update password" },
};

const endpoints = {
  register: "/api/auth/register",
  forgot: "/api/auth/forgot-password",
  reset: "/api/auth/reset-password",
};

export function AccountActionForm({
  mode,
  className = "",
  eyebrow = "CUSTOMER ACCOUNT",
  title,
  showOptionalDetails = true,
  redirectTo = "/my-account",
  children,
}: {
  mode: Mode;
  className?: string;
  eyebrow?: string;
  title?: string;
  showOptionalDetails?: boolean;
  redirectTo?: string;
  children?: ReactNode;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const data: Record<string, string> = {};
    fields.forEach((value, key) => {
      if (typeof value === "string") data[key] = value;
    });

    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(endpoints[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not complete the request.");
      setNotice(result.message || "Done.");
      if (mode === "register") {
        router.replace(redirectTo);
        router.refresh();
        return;
      }
      if (mode === "reset") setTimeout(() => router.push("/my-account"), 1200);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not complete the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`account-card ${className}`.trim()}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title || messages[mode].title}</h2>
      {children}
      <form className="login-form" onSubmit={submit}>
        {mode === "register" && <label>Name<input name="name" autoComplete="name" required minLength={2} maxLength={160} /></label>}
        {(mode === "register" || mode === "forgot") && <label>Email<input type="email" name="email" required autoComplete="email" /></label>}
        {(mode === "register" || mode === "reset") && (
          <label>Password<PasswordVisibilityInput name="password" required minLength={12} maxLength={128} autoComplete="new-password" />
            <small>Use at least 12 characters.</small>
          </label>
        )}
        {mode === "register" && showOptionalDetails && <>
          <label>Company<input name="company" autoComplete="organization" maxLength={160} /></label>
          <label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
        </>}
        <button className="button button-primary" disabled={busy}>
          {busy ? "Working…" : messages[mode].button}
        </button>
      </form>
      {notice && <p className="form-notice" role="status">{notice}</p>}
    </div>
  );
}
