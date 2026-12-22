import { getDashboard } from "@/server/analytics";
import { todayIn } from "@/server/domain/periods";
import { handle, json } from "@/server/http";

/** This month's totals for the phone app. `today` is the user's calendar day, used as the default for new entries. */
export function GET(req: Request) {
  return handle(
    req,
    async (userId) => {
      const { currency, timezone, period, totals, recordedBalance } = await getDashboard(userId);
      return json({ currency, today: todayIn(timezone, new Date()), period, totals, recordedBalance });
    },
    { mutating: false },
  );
}
