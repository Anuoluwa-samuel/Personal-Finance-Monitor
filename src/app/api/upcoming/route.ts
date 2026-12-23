import { handle, json } from "@/server/http";
import { getUpcoming } from "@/server/upcoming";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await getUpcoming(userId)), { mutating: false });
}
