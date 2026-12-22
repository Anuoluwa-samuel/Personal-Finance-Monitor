"use client";
import QRCode from "qrcode";
import { useState } from "react";
import { buttonClass, Field, FormMessage, secondaryButtonClass } from "@/components/ui/field";
import { ListSkeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

type Setup = { qr: string; key: string };

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
      <p className="font-medium">Save these backup codes now</p>
      <p className="text-sm text-muted">Each one signs you in once if you lose your phone. They are not shown again.</p>
      <ul className="grid grid-cols-2 gap-1 font-mono text-sm">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
    </div>
  );
}

export function TwoFactorSettings() {
  const session = authClient.useSession();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const enabled = Boolean(session.data?.user.twoFactorEnabled);

  async function run(action: () => Promise<string | null>) {
    setError(null);
    setPending(true);
    setError(await action());
    setPending(false);
  }
  const problem = (status: number | undefined, otherwise: string) => (status === 429 ? "Too many attempts. Wait a moment and try again." : otherwise);

  function withPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const password = String(new FormData(form).get("twoFactorPassword"));
    const intent = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    void run(async () => {
      if (intent === "disable") {
        const { error } = await authClient.twoFactor.disable({ password });
        if (error) return problem(error.status, "That password is not right.");
        setCodes(null);
        await session.refetch();
      } else if (intent === "codes") {
        const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
        if (error) return problem(error.status, "That password is not right.");
        setCodes(data.backupCodes);
      } else {
        const { data, error } = await authClient.twoFactor.enable({ password });
        if (error || !data || !("totpURI" in data)) return problem(error?.status, "That password is not right.");
        setSetup({ qr: await QRCode.toDataURL(data.totpURI, { margin: 1, width: 200 }), key: new URL(data.totpURI).searchParams.get("secret") ?? "" });
        setCodes(data.backupCodes);
      }
      form.reset();
      return null;
    });
  }

  function confirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("totpCode")).replace(/\s/g, "");
    void run(async () => {
      const { error } = await authClient.twoFactor.verifyTotp({ code });
      if (error) return problem(error.status, "That code is not right. Check the time on your phone and try again.");
      setSetup(null);
      await session.refetch();
      return null;
    });
  }

  if (session.isPending) return <ListSkeleton label="Loading two-factor settings" />;

  return (
    <div className="space-y-3">
      <p className="text-muted">
        {enabled
          ? "On. Signing in with your password also needs a code from your authenticator app."
          : "Off. Turn it on to need a code from an authenticator app, such as Google Authenticator, as well as your password."}
      </p>
      {error ? <FormMessage kind="error">{error}</FormMessage> : null}
      {setup ? (
        <form method="post" onSubmit={confirm} className="space-y-3">
          <p>1. Scan this with your authenticator app, or type the key into it.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- generated in the browser, nothing to optimise */}
          <img src={setup.qr} alt="QR code for your authenticator app" width={200} height={200} className="rounded-lg bg-white" />
          <p className="break-all font-mono text-sm">{setup.key}</p>
          {codes ? <BackupCodes codes={codes} /> : null}
          <p>2. Enter the code the app shows to finish.</p>
          <Field label="6-digit code" id="totpCode" autoComplete="one-time-code" inputMode="numeric" required />
          <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Checking…" : "Turn on"}</button>
        </form>
      ) : (
        <>
          {codes ? <BackupCodes codes={codes} /> : null}
          <form method="post" onSubmit={withPassword} className="space-y-3">
            <Field label="Your password" id="twoFactorPassword" type="password" autoComplete="current-password" required />
            <div className="flex flex-wrap gap-3">
              {enabled ? (
                <>
                  <button type="submit" value="codes" disabled={pending} className={secondaryButtonClass}>New backup codes</button>
                  <button type="submit" value="disable" disabled={pending} className={`${secondaryButtonClass} text-expense`}>Turn off</button>
                </>
              ) : (
                <button type="submit" value="enable" disabled={pending} className={buttonClass}>{pending ? "Starting…" : "Set up two-factor"}</button>
              )}
            </div>
          </form>
        </>
      )}
    </div>
  );
}
