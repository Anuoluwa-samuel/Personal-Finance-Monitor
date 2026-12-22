import { z } from "zod";
import { handle, json, readJson } from "@/server/http";
import { pauseRule, resumeRule } from "@/server/recurring";

const body = z.object({ action: z.enum(["pause", "resume"]) }).strict();

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await (body.parse(await readJson(req)).action === "pause" ? pauseRule(userId, id) : resumeRule(userId, id));
      return json({ ok: true });
    },
    { mutating: true },
  );
}
