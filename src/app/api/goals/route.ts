import { handle, json, readJson } from "@/server/http";
import { createGoal, listGoals } from "@/server/savings";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await listGoals(userId)), { mutating: false });
}

export function POST(req: Request) {
  return handle(req, async (userId) => json({ id: await createGoal(userId, (await readJson(req)) as never) }, 201), { mutating: true });
}
