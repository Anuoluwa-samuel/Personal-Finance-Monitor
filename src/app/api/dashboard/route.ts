import { getDashboard } from "@/server/analytics";
import { getSafeToSpend } from "@/server/budgets";
import { decimalToMinor, type CurrencyCode } from "@/server/domain/money";
import { addDays, addMonths, lastOfMonth, todayIn } from "@/server/domain/periods";
import { handle, json } from "@/server/http";
import { getHabits } from "@/server/habits";
import { getInsights } from "@/server/insights";
import { countPending, generateOccurrences } from "@/server/recurring";

/**
 * Figures for the phone app. `today` is the user's calendar day, used as the default for new entries. For the current
 * month, `change` compares with the same days of last month (whole percent), and is null when there is nothing to
 * compare with.
 */
export function GET(req: Request) {
  return handle(
    req,
    async (userId) => {
      const query = new URL(req.url).searchParams;
      const input = { preset: query.get("period") ?? undefined, from: query.get("from") ?? undefined, to: query.get("to") ?? undefined };
      const { currency, timezone, period, totals, recordedBalance, expenseByCategory, monthly } = await getDashboard(userId, input);
      const today = todayIn(timezone, new Date());

      let change: { income: number | null; expense: number | null } = { income: null, expense: null };
      if (period.preset === "this_month") {
        const from = addMonths(today, -1);
        const sameDay = addDays(from, Number(today.slice(8)) - 1);
        const to = sameDay < lastOfMonth(from) ? sameDay : lastOfMonth(from);
        const before = (await getDashboard(userId, { preset: "custom", from, to })).totals;
        change = { income: percentChange(totals.income, before.income, currency), expense: percentChange(totals.expense, before.expense, currency) };
      }
      await generateOccurrences({ userId });
      const waiting = await countPending(userId);
      const safeToSpend = await getSafeToSpend(userId, today);
      const habits = await getHabits(userId, today);
      const insights = await getInsights(userId, today, currency);
      return json({ insights, habits, safeToSpend, currency, today, period, totals, recordedBalance, expenseByCategory, monthly, change, waiting });
    },
    { mutating: false },
  );
}

function percentChange(now: string, before: string, currency: CurrencyCode): number | null {
  const base = decimalToMinor(before, currency);
  return base === 0n ? null : Number(((decimalToMinor(now, currency) - base) * 100n) / base);
}
