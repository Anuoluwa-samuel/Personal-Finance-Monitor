import { handle, json } from "@/server/http";
import { listGoals } from "@/server/savings";

export function GET(req: Request) {
  return handle(req, async (userId) => json((await listGoals(userId)).filter((g) => g.status !== "archived")), { mutating: false });
}
