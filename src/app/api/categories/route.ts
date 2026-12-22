import { handle, json } from "@/server/http";
import { listUsableCategories } from "@/server/transactions";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await listUsableCategories(userId)), { mutating: false });
}
