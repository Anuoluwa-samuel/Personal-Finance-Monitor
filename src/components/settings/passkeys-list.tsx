"use client";
import { useCallback, useEffect, useState } from "react";
import { buttonClass, Field, FormMessage, secondaryButtonClass } from "@/components/ui/field";
import { ListSkeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

type P = { id: string; name?: string | null; createdAt?: Date | string | null };

export function PasskeysList() {
  const [passkeys, setPasskeys] = useState<P[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await authClient.passkey.listUserPasskeys();
    if (error) return setError("Could not load your passkeys.");
    setPasskeys(data as P[]);
  }, []);
  useEffect(() => {
    // Loads data from the auth API once on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("passkeyName")).trim();
    setError(null);
    setPending(true);
    const result = await authClient.passkey.addPasskey({ name: name || "Passkey" });
    setPending(false);
    if (result?.error) {
      const code = "code" in result.error ? result.error.code : undefined;
      setError(
        code === "SESSION_NOT_FRESH"
          ? "For your security, sign out and sign in again, then add the passkey."
          : "The passkey was not added. The request may have been cancelled, or this device already has one.",
      );
      return;
    }
    form.reset();
    await load();
  }

  async function remove(id: string) {
    setError(null);
    const { error } = await authClient.passkey.deletePasskey({ id });
    if (error) return setError("Could not remove that passkey.");
    await load();
  }

  return (
    <div className="space-y-3">
      <p className="text-muted">Sign in with Face ID, Touch ID, or a security key instead of typing your password. Resetting your password removes all passkeys.</p>
      {error ? <FormMessage kind="error">{error}</FormMessage> : null}
      {passkeys === null ? (
        <ListSkeleton label="Loading passkeys" />
      ) : passkeys.length === 0 ? (
        <p className="text-muted">No passkeys yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {passkeys.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p className="break-words font-medium">{p.name || "Passkey"}</p>
                {p.createdAt ? <p className="text-muted">Added {new Date(p.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p> : null}
              </div>
              <button type="button" className={secondaryButtonClass} onClick={() => remove(p.id)}>
                Remove<span className="sr-only"> {p.name || "passkey"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="space-y-3">
        <Field label="Label for this passkey (optional)" id="passkeyName" maxLength={60} placeholder="My laptop" />
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Waiting for your device…" : "Add a passkey"}</button>
      </form>
    </div>
  );
}
