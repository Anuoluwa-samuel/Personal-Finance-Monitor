import Link from "next/link";
import { PrintButton } from "@/components/dashboard/print-button";
import { buttonClass, inputClass, secondaryButtonClass } from "@/components/ui/field";
import { formatDay, formatMonthLong, money } from "@/lib/format";
import { getDashboard } from "@/server/analytics";
import { addMonths, lastOfMonth, todayIn } from "@/server/domain/periods";
import { getPreferences } from "@/server/preferences";
import { requireUserId } from "@/server/session";

export const metadata = { title: "Monthly report · Ispentit" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const asked = (await searchParams).month;
  const userId = await requireUserId();
  const today = todayIn((await getPreferences(userId)).timezone, new Date());
  const thisMonth = today.slice(0, 7);
  // Anything that is not a month up to this one shows this month.
  const month = typeof asked === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) && asked <= thisMonth ? asked : thisMonth;
  const from = `${month}-01`;
  const to = month === thisMonth ? today : lastOfMonth(from);
  const { totals, currency, expenseByCategory } = await getDashboard(userId, { preset: "custom", from, to });
  const m = (v: string) => money(v, currency);
  const previous = addMonths(from, -1).slice(0, 7);

  return (
    <div className="form-card mx-auto max-w-2xl space-y-6">
      <div className="space-y-3 print:hidden">
        <Link href="/dashboard" className="text-sm underline">← Dashboard</Link>
        <form action="/report" method="get" className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="month" className="block text-sm font-medium">Month</label>
            <input id="month" name="month" type="month" defaultValue={month} max={thisMonth} className={`${inputClass} !w-48`} />
          </div>
          <button type="submit" className={secondaryButtonClass}>Show</button>
          <Link href={`/report?month=${previous}`} className={secondaryButtonClass}>Previous month</Link>
          <PrintButton className={buttonClass} />
        </form>
      </div>

      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{formatMonthLong(from)} report</h1>
        <p className="text-muted">{formatDay(from)} to {formatDay(to)}. Only what was recorded in Ispentit.</p>
      </header>

      <dl className="grid grid-cols-3 gap-3">
        {([["Income", totals.income], ["Expenses", totals.expense], ["Net", totals.net]] as const).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border p-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="break-words text-xl font-semibold tabular-nums">{m(value)}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="where">
        <h2 id="where" className="text-lg font-semibold">Where the money went</h2>
        {expenseByCategory.length === 0 ? (
          <p className="py-3 text-muted">No expenses recorded.</p>
        ) : (
          <table className="mt-2 w-full text-left">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-2 font-medium">Category</th>
                <th scope="col" className="py-2 text-right font-medium">Share</th>
                <th scope="col" className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenseByCategory.map((c) => (
                <tr key={c.categoryId} className="border-b border-border/60">
                  <td className="py-2">{c.name}</td>
                  <td className="py-2 text-right tabular-nums">{c.sharePercent.toFixed(1)}%</td>
                  <td className="py-2 text-right tabular-nums">{m(c.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
