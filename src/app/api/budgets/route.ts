import { listBudgets } from "@/server/budgets";
import { handle, json } from "@/server/http";

export function GET(req: Request) {
  return handle(req, async (userId) => json((await listBudgets(userId)).filter((b) => !b.archived)), { mutating: false });
}
