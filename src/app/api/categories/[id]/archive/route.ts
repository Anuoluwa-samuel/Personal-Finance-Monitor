import { z } from "zod";
import { setCategoryArchived } from "@/server/categories";
import { handle, json, readJson } from "@/server/http";

const body = z.object({ archived: z.boolean() }).strict();

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await setCategoryArchived(userId, id, body.parse(await readJson(req)).archived);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
