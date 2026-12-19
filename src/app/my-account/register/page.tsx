import Link from "next/link";
import { AccountActionForm } from "@/components/account-actions";
export default function RegisterPage(){return <section className="wrap auth-page"><AccountActionForm mode="register"/><aside className="account-side"><h3>Already registered?</h3><Link href="/my-account">Sign in →</Link></aside></section>;}
