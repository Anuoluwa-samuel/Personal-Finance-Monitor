import { z } from "zod";
import { handle, json, readJson } from "@/server/http";
import { postOccurrence, skipOccurrence } from "@/server/recurring";

const body = z.object({ action: z.enum(["post", "skip"]), amount: z.string().optional(), transactionDate: z.string().optional() }).strict();

/** Confirms a waiting item (recording it as a transaction) or skips it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      const { action, ...changes } = body.parse(await readJson(req));
      if (action === "skip") await skipOccurrence(userId, id);
      else await postOccurrence(userId, id, changes); // amount and date are checked there
      return json({ ok: true });
    },
    { mutating: true },
  );
}
