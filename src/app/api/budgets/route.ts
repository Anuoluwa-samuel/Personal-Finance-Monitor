import { createBudget, listBudgets } from "@/server/budgets";
import { handle, json, readJson } from "@/server/http";

export function GET(req: Request) {
  return handle(req, async (userId) => json((await listBudgets(userId)).filter((b) => !b.archived)), { mutating: false });
}

export function POST(req: Request) {
  return handle(req, async (userId) => json({ id: await createBudget(userId, (await readJson(req)) as never) }, 201), { mutating: true });
}
