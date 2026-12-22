import { createAccount, listAccounts } from "@/server/accounts";
import { handle, json, readJson } from "@/server/http";

/** Accounts a new transaction can be recorded against; `?all=1` includes archived ones for managing them. */
export function GET(req: Request) {
  const all = new URL(req.url).searchParams.has("all");
  return handle(req, async (userId) => json((await listAccounts(userId)).filter((a) => all || !a.archived)), { mutating: false });
}

export function POST(req: Request) {
  return handle(req, async (userId) => json({ id: await createAccount(userId, (await readJson(req)) as never) }, 201), { mutating: true });
}
