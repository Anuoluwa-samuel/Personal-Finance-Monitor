import { createCategory, listCategories } from "@/server/categories";
import { handle, json, readJson } from "@/server/http";
import { listUsableCategories } from "@/server/transactions";

/** Categories that can be picked; `?all=1` includes archived ones and usage counts for managing them. */
export function GET(req: Request) {
  const all = new URL(req.url).searchParams.has("all");
  return handle(req, async (userId) => json(await (all ? listCategories(userId) : listUsableCategories(userId))), { mutating: false });
}

export function POST(req: Request) {
  return handle(req, async (userId) => json(await createCategory(userId, (await readJson(req)) as never), 201), { mutating: true });
}
