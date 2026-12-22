"use client";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { AuthHeader } from "@/components/auth/auth-header";
import { authClient } from "@/lib/auth-client";
import { buttonClass, Field, FormMessage } from "@/components/ui/field";

/** The second step of a password sign-in for accounts with two-factor on. */
export function TwoFactorForm({ onRestart }: { onRestart: () => void }) {
  const router = useRouter();
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const code = String(new FormData(e.currentTarget).get("code")).trim();
    const { error } = backup ? await authClient.twoFactor.verifyBackupCode({ code }) : await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    setPending(false);
    if (error) {
      setError(
        error.status === 429
          ? "Too many attempts. Wait a while and try again."
          : error.code === "INVALID_TWO_FACTOR_COOKIE" || error.code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE"
            ? "This step has expired. Sign in again."
            : "That code is not right. Check it and try again.",
      );
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <>
      <AuthHeader Icon={ShieldCheck} title="Enter your code">
        {backup ? "Type one of the backup codes you saved. Each works once." : "Type the 6-digit code from your authenticator app."}
      </AuthHeader>
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {error ? <FormMessage kind="error">{error}</FormMessage> : null}
        <Field key={String(backup)} label={backup ? "Backup code" : "Code"} id="code" autoComplete="one-time-code" inputMode={backup ? "text" : "numeric"} autoCapitalize="none" required autoFocus />
        <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
          {pending ? "Checking…" : "Verify"}
        </button>
      </form>
      <button type="button" onClick={() => { setBackup(!backup); setError(null); }} className="min-h-11 self-center text-sm underline">
        {backup ? "Use your authenticator app" : "Use a backup code"}
      </button>
      <button type="button" onClick={onRestart} className="min-h-11 self-center text-sm text-muted underline">
        Back to sign in
      </button>
    </>
  );
}
