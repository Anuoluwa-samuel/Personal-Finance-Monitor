import { handle, json, readJson } from "@/server/http";
import { createRule, generateOccurrences, listPending, listRules } from "@/server/recurring";

export function GET(req: Request) {
  return handle(
    req,
    async (userId) => {
      await generateOccurrences({ userId }); // also runs on a schedule; this keeps the list current without it
      const [pending, rules] = await Promise.all([listPending(userId), listRules(userId)]);
      return json({ pending, rules });
    },
    { mutating: false },
  );
}

export function POST(req: Request) {
  return handle(req, async (userId) => json({ id: await createRule(userId, (await readJson(req)) as never) }, 201), { mutating: true });
}
