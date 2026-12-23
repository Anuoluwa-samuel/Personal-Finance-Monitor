import { handle, json, readJson } from "@/server/http";
import { createTransfer, listTransfers } from "@/server/transfers";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await listTransfers(userId)), { mutating: false });
}

export function POST(req: Request) {
  return handle(
    req,
    async (userId) => {
      await createTransfer(userId, (await readJson(req)) as never);
      return json({ ok: true }, 201);
    },
    { mutating: true },
  );
}
