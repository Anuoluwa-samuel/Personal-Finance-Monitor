import Link from "next/link";
import { UserPlus } from "lucide-react";
import { AuthHeader } from "@/components/auth/auth-header";
import { RegisterForm } from "@/components/auth/register-form";
export const metadata = { title: "Create account · Ispentit" };

export default function Page() {
  return (
    <>
      <AuthHeader Icon={UserPlus} title="Create account">Start tracking what you earn and spend. You can add a passkey afterwards in Settings.</AuthHeader>
      <RegisterForm />
      <p className="text-center text-sm text-muted">Already registered? <Link href="/login" className="underline">Sign in</Link></p>
    </>
  );
}
