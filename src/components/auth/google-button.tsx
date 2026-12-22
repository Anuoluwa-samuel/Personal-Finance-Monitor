"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { FormMessage, secondaryButtonClass } from "@/components/ui/field";

/** Only rendered when the server has Google sign-in configured. */
export function GoogleButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function start() {
    setError(null);
    setPending(true);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard", errorCallbackURL: "/login" });
    // On success the browser is already leaving for Google.
    if (error) {
      setError(error.status === 429 ? "Too many attempts. Wait a minute and try again." : "Could not reach Google sign-in. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      {error ? <FormMessage kind="error">{error}</FormMessage> : null}
      <button type="button" onClick={start} disabled={pending} className={`${secondaryButtonClass} w-full gap-2`}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
          <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
    </div>
  );
}
