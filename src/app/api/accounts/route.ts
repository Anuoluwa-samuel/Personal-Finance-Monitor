import { listAccounts } from "@/server/accounts";
import { handle, json } from "@/server/http";

/** Accounts a new transaction can be recorded against. */
export function GET(req: Request) {
  return handle(req, async (userId) => json((await listAccounts(userId)).filter((a) => !a.archived)), { mutating: false });
}
