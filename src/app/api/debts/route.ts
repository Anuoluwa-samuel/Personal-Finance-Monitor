import { createDebt, listDebts } from "@/server/debts";
import { handle, json, readJson } from "@/server/http";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await listDebts(userId)), { mutating: false });
}

export function POST(req: Request) {
  return handle(
    req,
    async (userId) => {
      await createDebt(userId, (await readJson(req)) as never);
      return json({ ok: true }, 201);
    },
    { mutating: true },
  );
}
