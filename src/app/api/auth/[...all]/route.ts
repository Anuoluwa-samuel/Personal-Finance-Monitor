import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";

const handlers = toNextJsHandler(auth);

const CHALLENGE_HEADER = "x-two-factor-challenge";
/** The name starts "__Secure-" in production. */
const CHALLENGE_COOKIE = /(?:^|,\s*)((?:__Secure-)?better-auth\.two_factor)=([^;]+)/;

/**
 * Every current browser sends Sec-Fetch-* headers, which page scripts cannot remove, and native apps do not send them.
 */
const isBrowser = (req: Request) => req.headers.has("sec-fetch-mode");

/**
 * The phone app keeps no cookies, so the pending second step of a sign-in reaches it as a header, and it sends that
 * header back with the code. This turns it into the cookie the auth library expects. Only for requests that are not
 * from a browser and carry no cookie, so it cannot be used to skip the browser's origin check.
 */
async function withChallenge(req: Request) {
  const challenge = req.headers.get(CHALLENGE_HEADER);
  if (!challenge || isBrowser(req) || req.headers.has("cookie") || !/^[\w%.=+/-]{1,300}$/.test(challenge)) return req;
  const headers = new Headers(req.headers);
  // Sent under both names: which one is read depends on whether the server marks its cookies secure.
  headers.set("cookie", `__Secure-better-auth.two_factor=${challenge}; better-auth.two_factor=${challenge}`);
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
    const challenge = CHALLENGE_COOKIE.exec(res.headers.get("set-cookie") ?? "")?.[2];
    if (!challenge) return res;
    const forApp = new Response(res.body, res);
    forApp.headers.set(CHALLENGE_HEADER, challenge);
    return forApp;
  };
}

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
