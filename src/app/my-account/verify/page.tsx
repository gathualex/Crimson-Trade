import Link from "next/link";

export default function VerifyPage() {
  return (
    <section className="wrap auth-page">
      <div className="account-card">
        <h2>Check your email</h2>
        <p>Open the Supabase confirmation link we sent to finish creating your account.</p>
        <Link href="/my-account">Return to sign in</Link>
      </div>
    </section>
  );
}
