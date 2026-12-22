"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fingerprint, KeyRound, ScanFace, ShieldCheck } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { AuthHeader } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { authClient } from "@/lib/auth-client";
import { buttonClass, Field, FormMessage, secondaryButtonClass } from "@/components/ui/field";

const noSubscribe = () => () => {};

export function LoginForm({ google = false, failed = false }: { google?: boolean; failed?: boolean } = {}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(
    failed ? "Google could not sign you in. If you are new here, sign-up may be invite only." : null,
  );
  const [pending, setPending] = useState(false);
  const [wantsPassword, setWantsPassword] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  // Browsers without passkey support go straight to the password form.
  const supported = useSyncExternalStore(noSubscribe, () => "PublicKeyCredential" in window, () => true);
  const usePassword = wantsPassword || !supported;

  async function withPasskey() {
    setError(null);
    setPending(true);
    const result = await authClient.signIn.passkey();
    setPending(false);
    if (result?.error) {
      setError(
        result.error.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : "That passkey did not work, or the request was cancelled. Try again or use your password.",
      );
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const { data, error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setPending(false);
    if (error) {
      setError(
        error.code === "EMAIL_NOT_VERIFIED"
          ? "Please verify your email first. Check your inbox for the link we sent."
          : error.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : "Incorrect email or password.",
      );
      return;
    }
    if (data && "twoFactorRedirect" in data) {
      setNeedsCode(true);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  if (needsCode) return <TwoFactorForm onRestart={() => setNeedsCode(false)} />;

  const linkButton = "inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full px-4 text-sm font-medium";
  const signUp = (
    <p className="text-center text-sm text-muted">
      New here? <Link href="/register" className="underline">Create an account</Link>
    </p>
  );

  if (!usePassword) {
    return (
      <>
        <AuthHeader Icon={Fingerprint} title="Sign in with a passkey">Use Face ID, Touch ID, or a security key. Nothing to remember.</AuthHeader>
        {error ? <FormMessage kind="error">{error}</FormMessage> : null}
        <button type="button" onClick={withPasskey} disabled={pending} className={`${buttonClass} w-full gap-2`}>
          <ScanFace size={18} aria-hidden="true" />
          {pending ? "Waiting for your device…" : "Continue with passkey"}
        </button>
        <button type="button" onClick={() => { setError(null); setWantsPassword(true); }} className={linkButton}>
          <KeyRound size={16} aria-hidden="true" /> Use password instead
        </button>
        {google ? <GoogleButton /> : null}
        <p className="flex items-center justify-center gap-2 text-center text-xs text-muted">
          <ShieldCheck size={16} aria-hidden="true" className="shrink-0" /> Phishing-resistant. Ispentit only stores the public half of your key.
        </p>
        {signUp}
      </>
    );
  }

  return (
    <>
      <AuthHeader Icon={KeyRound} title="Sign in">Use your email and password.</AuthHeader>
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {error ? <FormMessage kind="error">{error}</FormMessage> : null}
        <Field label="Email" id="email" type="email" autoComplete="email" required autoFocus={wantsPassword} />
        <PasswordInput label="Password" id="password" autoComplete="current-password" required />
        <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-center text-sm text-muted">
          <Link href="/forgot-password" className="underline">
            Forgot your password?
          </Link>
        </p>
      </form>
      {supported ? (
        <button type="button" onClick={() => { setError(null); setWantsPassword(false); }} className={`${secondaryButtonClass} gap-2 !text-sm`}>
          <Fingerprint size={16} aria-hidden="true" /> Use a passkey instead
        </button>
      ) : null}
      {google ? <GoogleButton /> : null}
      {signUp}
    </>
  );
}
