import { LoginForm } from "@/components/auth/login-form";
import { googleEnabled } from "@/lib/google";
export const metadata = { title: "Sign in · Ispentit" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  // Google sends people back here with ?error=… when it could not sign them in. The value itself is never shown.
  const failed = Boolean((await searchParams).error);
  return <LoginForm google={googleEnabled} failed={failed} />;
}
