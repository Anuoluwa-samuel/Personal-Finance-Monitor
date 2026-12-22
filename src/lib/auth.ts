import "server-only";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { androidFingerprints, androidOrigin } from "@/lib/android";
import { env } from "@/lib/env";
import { googleEnabled } from "@/lib/google";
import { after } from "next/server";
import { bearer } from "better-auth/plugins/bearer";
import { twoFactor } from "better-auth/plugins/two-factor";
import { sendMail } from "@/lib/mailer";
import { signupAllowed } from "@/lib/signup";
import { hit } from "@/server/rate-limit";

const isProd = process.env.NODE_ENV === "production";

const EMAIL_LIMITS: Record<string, { name: string; max: number; windowSeconds: number }> = {
  "/sign-in/email": { name: "signin", max: 10, windowSeconds: 15 * 60 },
  "/sign-up/email": { name: "signup", max: 5, windowSeconds: 60 * 60 },
  "/request-password-reset": { name: "reset", max: 3, windowSeconds: 60 * 60 },
  "/send-verification-email": { name: "verify", max: 3, windowSeconds: 60 * 60 },
};

/**
 * Sends once the response has gone out, so response time does not reveal whether an address has an account.
 * after() keeps a serverless function alive until the send finishes; outside a request (seed scripts) it throws.
 */
function deliver(kind: string, mail: Parameters<typeof sendMail>[0]) {
  const send = () => sendMail(mail).catch((e) => console.error(`${kind} email failed:`, e instanceof Error ? e.message : "unknown error"));
  try {
    after(send);
  } catch {
    void send();
  }
}

export const auth = betterAuth({
  appName: "Ispentit",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: drizzleAdapter(db, { provider: "pg", schema }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    // A reset is how someone takes an account back, so a passkey an intruder added must not survive it.
    onPasswordReset: async ({ user }) => {
      await db.delete(schema.passkey).where(eq(schema.passkey.userId, user.id));
    },
    sendResetPassword: async ({ user, url }) => {
      deliver("password reset", {
        to: user.email,
        subject: "Reset your Ispentit password",
        text: `Use this link within one hour to reset your password:\n${url}\n\nResetting your password also removes your passkeys; you can add them again in Settings.\n\nIf you did not ask for this, ignore this email.`,
      });
    },
  },

  socialProviders: googleEnabled
    ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" as const } }
    : {},

  // The invite list covers every way of creating an account, including a first sign-in with Google.
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!signupAllowed(user.email, env.ALLOWED_SIGNUP_EMAILS)) {
            throw new APIError("FORBIDDEN", { code: "SIGNUP_CLOSED", message: "Sign-up is invite only." });
          }
        },
      },
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      deliver("verification", {
        to: user.email,
        subject: "Verify your Ispentit email",
        text: `Confirm your email within one hour:\n${url}`,
      });
    },
  },

  // Second layer on top of the per-IP limits below: these are keyed by the submitted email address, so spreading
  // attempts over many IP addresses (or spoofing a forwarded-for header) still cannot hammer one account or
  // flood one inbox. The key uses the address whether or not an account exists, so it reveals nothing.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const rule = EMAIL_LIMITS[ctx.path];
      const email = (ctx.body as { email?: unknown } | undefined)?.email;
      if (!rule || typeof email !== "string") return;
      if (ctx.path === "/sign-up/email" && !signupAllowed(email, env.ALLOWED_SIGNUP_EMAILS)) {
        throw new APIError("FORBIDDEN", { code: "SIGNUP_CLOSED", message: "Sign-up is invite only." });
      }
      const r = await hit(`auth:${rule.name}:${email.trim().toLowerCase().slice(0, 150)}`, rule.max, rule.windowSeconds);
      if (!r.allowed) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many attempts. Please wait and try again." });
    }),
  },

  user: { deleteUser: { enabled: true } },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

  // Stored in Postgres so limits hold across serverless instances.
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
      "/send-verification-email": { window: 60, max: 3 },
      "/passkey/verify-authentication": { window: 60, max: 5 },
      "/passkey/verify-registration": { window: 60, max: 5 },
      "/passkey/generate-authenticate-options": { window: 60, max: 10 },
    },
  },

  advanced: {
    useSecureCookies: isProd,
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: isProd },
  },

  plugins: [
    passkey({
      rpID: new URL(env.BETTER_AUTH_URL).hostname,
      rpName: "Ispentit",
      // The website, and the Android app signed with our certificate.
      origin: [new URL(env.BETTER_AUTH_URL).origin, ...androidFingerprints(env.ANDROID_CERT_SHA256).map(androidOrigin)],
      // A passkey signs in on its own, so the device must check who is holding it (biometric or PIN).
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
    }),
    // A 6-digit code from an authenticator app after the password, with one-time backup codes. A passkey already
    // checks the person on their own device, so passkey sign-in is not asked for a code.
    twoFactor({ issuer: "Ispentit" }),
    // Lets the phone app send its session as "Authorization: Bearer <token>". Unsigned tokens are ignored.
    bearer({ requireSignature: true }),
    // Must be last so Server Actions can set session cookies.
    nextCookies(),
  ],
});
