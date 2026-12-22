import Link from "next/link";
import { UserPlus } from "lucide-react";
import { AuthHeader } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";
import { RegisterForm } from "@/components/auth/register-form";
import { googleEnabled } from "@/lib/google";
export const metadata = { title: "Create account · Ispentit" };

export default function Page() {
  return (
    <>
      <AuthHeader Icon={UserPlus} title="Create account">Start tracking what you earn and spend. You can add a passkey afterwards in Settings.</AuthHeader>
      <RegisterForm />
      {googleEnabled ? <GoogleButton /> : null}
      <p className="text-center text-sm text-muted">Already registered? <Link href="/login" className="underline">Sign in</Link></p>
    </>
  );
}
