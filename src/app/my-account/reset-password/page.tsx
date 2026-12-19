import { AccountActionForm } from "@/components/account-actions";

export const instant = false;

export default function ResetPasswordPage() {
  return <section className="wrap auth-page"><AccountActionForm mode="reset" /></section>;
}
