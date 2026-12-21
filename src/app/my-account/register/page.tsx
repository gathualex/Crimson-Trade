import Link from "next/link";
import { AccountActionForm } from "@/components/account-actions";
import { getSafeRedirectPath } from "@/lib/safe-redirect";

export const instant = false;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const redirectTo = getSafeRedirectPath(next);

  return (
    <section className="wrap auth-page">
      <AccountActionForm mode="register" redirectTo={redirectTo} />
      <aside className="account-side">
        <h3>Already registered?</h3>
        <Link href={`/my-account?next=${encodeURIComponent(redirectTo)}`}>Sign in →</Link>
      </aside>
    </section>
  );
}
