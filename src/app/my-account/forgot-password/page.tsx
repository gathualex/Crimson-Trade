import Link from "next/link";
import { AccountActionForm } from "@/components/account-actions";
export default function ForgotPasswordPage(){return <section className="wrap auth-page"><AccountActionForm mode="forgot"/><aside className="account-side"><Link href="/my-account">Back to sign in →</Link></aside></section>;}
