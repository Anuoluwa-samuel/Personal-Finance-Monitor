import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const handlers = toNextJsHandler(auth);

/**
 * The bearer plugin puts the session token in a response header for the phone app. Browsers must never see it (their
 * session stays in an HttpOnly cookie). Every current browser sends Sec-Fetch-* headers, which page scripts cannot
 * remove, and native apps do not send them.
 */
function guard(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    const res = await handler(req);
    if (!req.headers.has("sec-fetch-mode") || !res.headers.has("set-auth-token")) return res;
    const safe = new Response(res.body, res);
    safe.headers.delete("set-auth-token");
    return safe;
  };
}

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
