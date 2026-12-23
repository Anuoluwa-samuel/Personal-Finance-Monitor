import Link from "next/link";
import { money } from "@/lib/format";
import type { SafeToSpend } from "@/server/budgets";
import type { CurrencyCode } from "@/server/domain/money";

/** Always about today and this month, whatever period the dashboard shows. */
export function SafeToSpendCard({ safe, currency }: { safe: SafeToSpend | null; currency: CurrencyCode }) {
  const over = safe?.left.startsWith("-");
  return (
    <section aria-labelledby="safe" className="rounded-lg border border-border bg-highlight p-5 text-highlight-foreground">
      <h2 id="safe" className="text-sm font-medium">Safe to spend today</h2>
      {safe ? (
        <>
          <p className="text-3xl font-semibold tabular-nums">{money(safe.today, currency)}</p>
          <p className="text-sm">
            {over ? `You are ${money(safe.left.slice(1), currency)} over this month’s budget.` : `${money(safe.left, currency)} left for ${safe.daysLeft} ${safe.daysLeft === 1 ? "day" : "days"}.`}
            {safe.scope === "categories" ? " Counts your budgeted categories only." : ""}{" "}
            <Link href={`/budgets/${safe.budgetId}`} className="underline">View budget</Link>
          </p>
        </>
      ) : (
        <p className="text-sm">
          <Link href="/budgets/new" className="underline">Set a budget for this month</Link> to see what you can spend each day.
        </p>
      )}
    </section>
  );
}
