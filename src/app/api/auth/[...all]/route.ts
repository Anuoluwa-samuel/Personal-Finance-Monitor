import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";

const handlers = toNextJsHandler(auth);

/**
 * Some sign-ins take two requests, linked by a short-lived signed cookie: the two-factor code step and passkeys.
 * Names start "__Secure-" in production.
 */
const CHALLENGES = [
  { header: "x-two-factor-challenge", cookie: "better-auth.two_factor" },
  { header: "x-passkey-challenge", cookie: "better-auth.better-auth-passkey" },
];

/**
 * Every current browser sends Sec-Fetch-* headers, which page scripts cannot remove, and native apps do not send them.
 */
const isBrowser = (req: Request) => req.headers.has("sec-fetch-mode");

/**
 * The phone app keeps no cookies, so a challenge reaches it as a header, and it sends that header back with its answer.
 * This turns it into the cookie the auth library expects. Only for requests that are not from a browser and carry no
 * cookie, so it cannot be used to skip the browser's origin check.
 */
async function withChallenge(req: Request) {
  if (isBrowser(req) || req.headers.has("cookie")) return req;
  const cookies = CHALLENGES.flatMap(({ header, cookie }) => {
    const value = req.headers.get(header);
    // Sent under both names: which one is read depends on whether the server marks its cookies secure.
    return value && /^[\w%.=+/-]{1,300}$/.test(value) ? [`__Secure-${cookie}=${value}`, `${cookie}=${value}`] : [];
  });
  if (cookies.length === 0) return req;
  const headers = new Headers(req.headers);
  headers.set("cookie", cookies.join("; "));
  headers.set("origin", new URL(env.BETTER_AUTH_URL).origin);
  return new Request(req.url, { method: req.method, headers, body: req.method === "GET" ? undefined : await req.text() });
}

/**
 * The bearer plugin puts the session token in a response header for the phone app. Browsers must never see it (their
 * session stays in an HttpOnly cookie).
 */
function guard(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    const res = await handler(await withChallenge(req));
    if (isBrowser(req)) {
      if (!res.headers.has("set-auth-token")) return res;
      const safe = new Response(res.body, res);
      safe.headers.delete("set-auth-token");
      return safe;
    }
    const setCookies = res.headers.get("set-cookie") ?? "";
    const found = CHALLENGES.flatMap(({ header, cookie }) => {
      const value = new RegExp(`(?:^|,\\s*)(?:__Secure-)?${cookie.replaceAll(".", "\\.")}=([^;,]+)`).exec(setCookies)?.[1];
      return value ? [[header, value] as const] : [];
    });
    if (found.length === 0) return res;
    const forApp = new Response(res.body, res);
    for (const [header, value] of found) forApp.headers.set(header, value);
    return forApp;
  };
}

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
