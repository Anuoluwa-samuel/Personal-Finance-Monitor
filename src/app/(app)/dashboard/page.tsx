import Link from "next/link";
import { buttonClass } from "@/components/ui/field";
import { AppError } from "@/lib/errors";
import { formatDay, formatMonth, formatShortDay, money } from "@/lib/format";
import { getDashboard, type DashboardData } from "@/server/analytics";
import { getActiveBudgetForMonth, getSafeToSpend } from "@/server/budgets";
import { SafeToSpendCard } from "@/components/dashboard/safe-to-spend";
import { BudgetProgress } from "@/components/budgets/budget-progress";
import { todayIn } from "@/server/domain/periods";
import { formatMonthLong } from "@/lib/format";
import { getHabits } from "@/server/habits";
import { HabitsCard } from "@/components/dashboard/habits";
import { getInsights } from "@/server/insights";
import { InsightsCard } from "@/components/dashboard/insights";
import { countPending, generateOccurrences } from "@/server/recurring";
import { getSavingsSummary } from "@/server/savings";
import { GoalProgress } from "@/components/goals/goal-progress";
import { listTransactions } from "@/server/transactions";
import { requireUserId } from "@/server/session";
import { decimalToMinor } from "@/server/domain/money";
import { CashFlowChart, CategoryDonut, IncomeExpenseChart } from "@/components/dashboard/charts";
import { ChartData } from "@/components/dashboard/data-table";
import { Motion } from "@/components/dashboard/motion";
import { PeriodFilter } from "@/components/dashboard/period-filter";
import { StatCard } from "@/components/dashboard/stat-card";
import { FormMessage } from "@/components/ui/field";

export const metadata = { title: "Dashboard · Ispentit" };

const first = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const num = (s: string) => Number(s); // chart drawing only; exact values are shown as text

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const userId = await requireUserId();

  let data: DashboardData;
  let notice: string | null = null;
  try {
    data = await getDashboard(userId, { preset: first(sp.period), from: first(sp.from), to: first(sp.to) });
  } catch (e) {
    if (!(e instanceof AppError) || e.code !== "VALIDATION") throw e;
    notice = e.message;
    data = await getDashboard(userId, {});
  }
  const recent = await listTransactions(userId, { pageSize: 8 });
  const thisMonth = todayIn(data.timezone, new Date());
  const currentBudget = await getActiveBudgetForMonth(userId, thisMonth);
  const safe = await getSafeToSpend(userId, thisMonth);
  const habits = await getHabits(userId, thisMonth);
  const insightList = await getInsights(userId, thisMonth, data.currency);
  const budgetWarnings = [
    ...(currentBudget?.overall && currentBudget.overall.status !== "ok" ? [`overall (${currentBudget.overall.percent}%)`] : []),
    ...(currentBudget?.lines.filter((l) => l.status !== "ok").map((l) => `${l.categoryName} (${l.percent}%)`) ?? []),
  ];
  await generateOccurrences({ userId });
  const waiting = await countPending(userId);
  const savings = await getSavingsSummary(userId, data.period.from, data.period.to);

  const { period, totals, currency } = data;
  const m = (v: string) => money(v, currency);
  const net = decimalToMinor(totals.net, currency);
  const hasPeriodData = totals.incomeCount + totals.expenseCount > 0;
  const hasAnyData = recent.total > 0;

  const seriesPoints = data.series.points.map((p) => ({ bucket: p.bucket, income: num(p.income), expense: num(p.expense), net: num(p.net) }));
  const monthlyPoints = data.monthly.map((p) => ({ bucket: p.bucket, income: num(p.income), expense: num(p.expense), net: num(p.net) }));
  // The donut shows the five biggest categories and folds the rest into one slice; the list beside it names them all.
  const color = (i: number) => `var(--chart-${Math.min(i + 1, 6)})`;
  const top = data.expenseByCategory.slice(0, 5).map((c, i) => ({ key: c.categoryId, value: num(c.amount), color: color(i) }));
  const rest = data.expenseByCategory.slice(5).reduce((sum, c) => sum + num(c.amount), 0);
  const slices = rest > 0 ? [...top, { key: "rest", value: rest, color: color(5) }] : top;
  const card = "rounded-lg border border-border bg-surface p-5";

  const bucketLabel = (b: string) => (data.series.granularity === "day" ? formatShortDay(b) : formatMonth(b));

  return (
    <Motion key={`${period.from}-${period.to}`} className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted">
          Showing <strong className="text-foreground">{period.label}</strong> ({formatDay(period.from)} to {formatDay(period.to)}, calendar days in {data.timezone}).{" "}
          <Link href="/report" className="underline">Monthly report</Link>
        </p>
      </header>

      {hasAnyData ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <SafeToSpendCard safe={safe} currency={currency} />
          <HabitsCard habits={habits} />
        </div>
      ) : null}

      {budgetWarnings.length ? (
        <p role="status" className="rounded-lg border border-border bg-highlight px-4 py-3 text-sm text-highlight-foreground">
          Close to or over budget this month: {budgetWarnings.join(", ")}.{" "}
          <Link href={`/budgets/${currentBudget!.id}`} className="underline">View budget</Link>
        </p>
      ) : null}

      <InsightsCard items={insightList} />

      <PeriodFilter active={period.preset} from={period.from} to={period.to} />
      {notice ? <FormMessage kind="error">{notice} Showing this month instead.</FormMessage> : null}

      {waiting > 0 ? (
        <p role="status" className="rounded-lg border border-border bg-highlight px-4 py-3 text-sm text-highlight-foreground">
          {waiting} recurring {waiting === 1 ? "item is" : "items are"} waiting for you to confirm or skip. They are not counted in these figures yet.{" "}
          <Link href="/recurring" className="underline">Review</Link>
        </p>
      ) : null}

      {!hasAnyData ? (
        <div className="rounded-lg border border-dashed border-border p-6">
          <h2 className="font-medium">No transactions recorded yet</h2>
          <p className="mt-1 text-muted">
            Totals and charts are calculated from the transactions you record. Nothing here is sample data.
          </p>
          <Link href="/transactions/new" className={`${buttonClass} mt-3`}>
            Add your first transaction
          </Link>
        </div>
      ) : null}

      <section aria-labelledby="overview" className="space-y-3">
        <h2 id="overview" className="sr-only">
          Overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid sm:col-span-3">
          <StatCard
            hero
            icon="balance"
            title="Recorded balance"
            value={m(data.recordedBalance)}
            definition="Opening balances of your accounts plus all-time recorded income minus expenses. Not a bank balance: it only reflects what you have entered."
          />
          </div>
          <StatCard
            icon="income"
            title="Income"
            value={m(totals.income)}
            tone="income"
            hint={`${totals.incomeCount} ${totals.incomeCount === 1 ? "entry" : "entries"}`}
            definition={`Income recorded in ${period.label}.`}
          />
          <StatCard
            icon="expense"
            title="Expenses"
            value={m(totals.expense)}
            tone="expense"
            hint={`${totals.expenseCount} ${totals.expenseCount === 1 ? "entry" : "entries"}`}
            definition={`Expenses recorded in ${period.label}.`}
          />
          <StatCard
            icon="net"
            title="Net cash flow"
            value={m(totals.net)}
            tone={net > 0n ? "income" : net < 0n ? "expense" : undefined}
            hint={net > 0n ? "Surplus (income above expenses)" : net < 0n ? "Deficit (expenses above income)" : "Break-even"}
            definition="Income minus expenses for the period. A surplus is not the same as money saved."
          />
        </div>
      </section>

      {/* Two columns on wide screens; a single column in reading order below that. */}
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <section data-enter aria-labelledby="trend" className="rounded-lg border border-border bg-surface p-5">
            <h2 id="trend" className="text-lg font-semibold">
              Income and expenses
            </h2>
            <p className="text-sm text-muted">By {data.series.granularity} for {period.label}.</p>
            {hasPeriodData ? (
              <IncomeExpenseChart
                points={seriesPoints}
                granularity={data.series.granularity}
                label={`Bar chart of income and expenses by ${data.series.granularity} for ${period.label}. Totals: income ${m(totals.income)}, expenses ${m(totals.expense)}.`}
              />
            ) : (
              <p className="py-8 text-muted">No income or expenses recorded in this period.</p>
            )}
            {hasPeriodData ? (
              <ChartData
                summary={`Income ${m(totals.income)} and expenses ${m(totals.expense)} in ${period.label}.`}
                headers={[data.series.granularity === "day" ? "Day" : "Month", "Income", "Expenses"]}
                rows={data.series.points.filter((p) => p.income !== "0.00" || p.expense !== "0.00").map((p) => [bucketLabel(p.bucket), m(p.income), m(p.expense)])}
              />
            ) : null}
          </section>

        <section data-enter aria-labelledby="monthly" className="rounded-lg border border-border bg-surface p-5">
          <h2 id="monthly" className="text-lg font-semibold">
            Monthly cash flow
          </h2>
          <p className="text-sm text-muted">Income and expenses over the last 12 months.</p>
          {data.monthly.every((p) => p.income === "0.00" && p.expense === "0.00") ? (
            <p className="py-8 text-muted">No transactions in the last 12 months.</p>
          ) : (
            <CashFlowChart
              points={monthlyPoints}
              label={`Area chart of income and expenses for each of the last 12 months, from ${formatMonth(data.monthly[0].bucket)} to ${formatMonth(data.monthly[11].bucket)}.`}
            />
          )}
          <ChartData
            summary="Income, expenses and net cash flow for each of the last 12 months."
            headers={["Month", "Income", "Expenses", "Net"]}
            rows={data.monthly.map((p) => [formatMonth(p.bucket), m(p.income), m(p.expense), m(p.net)])}
          />
        </section>

          <section data-enter aria-labelledby="recent" className="rounded-lg border border-border bg-surface p-5">
            <h2 id="recent" className="text-lg font-semibold">
              Recent transactions
            </h2>
            <p className="text-sm text-muted">
              Your latest records across all dates, newest first. <Link href="/transactions" className="underline">View all</Link>
            </p>
            {recent.items.length === 0 ? (
              <p className="py-8 text-muted">Nothing recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="py-2 pr-3 font-medium">Date</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Description</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Category</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Type</th>
                      <th scope="col" className="py-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.items.map((t) => (
                      <tr key={t.id} className="border-b border-border/60">
                        <td className="py-2 pr-3 whitespace-nowrap">{formatDay(t.transactionDate)}</td>
                        <td className="py-2 pr-3">
                          <Link href={`/transactions/${t.id}`} className="inline-flex min-h-11 items-center underline">{t.description}</Link>
                        </td>
                        <td className="py-2 pr-3"><span className="whitespace-nowrap rounded-full bg-sidebar px-2.5 py-1">{t.categoryName}</span></td>
                        <td className="py-2 pr-3">{t.kind === "income" ? "Income" : "Expense"}</td>
                        <td className={`py-2 text-right tabular-nums ${t.kind === "income" ? "text-income" : "text-expense"}`}>
                          {t.kind === "income" ? "+" : "−"}
                          {m(t.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <div data-enter className={`${card} space-y-3`}>
            <h2 className="text-lg font-semibold">Budget for {formatMonthLong(thisMonth.slice(0, 7) + "-01")} (current month, whatever period is selected)</h2>
            {currentBudget ? (
              <div className="space-y-4">
                {currentBudget.overall ? <BudgetProgress label="Overall" p={currentBudget.overall} /> : null}
                {currentBudget.lines
                  .filter((l) => l.status !== "ok" || !currentBudget.overall)
                  .slice(0, 3)
                  .map((l) => <BudgetProgress key={l.categoryId} label={l.categoryName} p={l} />)}
                <Link href={`/budgets/${currentBudget.id}`} className="inline-flex min-h-11 items-center underline">View budget</Link>
              </div>
            ) : (
              <p className="text-muted">
                No budget set for this month. <Link href="/budgets/new" className="underline">Create one</Link>.
              </p>
            )}
          </div>
          <section data-enter aria-labelledby="cats" className="rounded-lg border border-border bg-surface p-5">
            <h2 id="cats" className="text-lg font-semibold">
              Where the money went
            </h2>
            <p className="text-sm text-muted">Expenses by category, {period.label}.</p>
            {data.expenseByCategory.length === 0 ? (
              <p className="py-8 text-muted">No expenses recorded in this period.</p>
            ) : (
              <div className="mt-4 space-y-5">
                <CategoryDonut slices={slices} />
                <ul className="space-y-3">
                  {data.expenseByCategory.map((c, i) => (
                    <li key={c.categoryId} className="flex items-center gap-3">
                      <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: color(i) }} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{c.name}</span>
                        <span className="block text-sm tabular-nums text-muted">{m(c.amount)}</span>
                      </span>
                      <span className="rounded-full bg-sidebar px-2.5 py-1 text-sm font-medium tabular-nums">{c.sharePercent.toFixed(1)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <div data-enter className={`${card} space-y-3`}>
            <h2 className="text-lg font-semibold">Savings goals</h2>
            <p>
              <span data-count className="text-xl font-semibold tabular-nums">{m(savings.contributedInPeriod)}</span>{" "}
              <span className="text-muted">
                set aside in {period.label} across {savings.contributionCount} {savings.contributionCount === 1 ? "contribution" : "contributions"}.
                Planning records: not deducted from your balance, and not a bank transfer.
              </span>
            </p>
            {savings.activeGoals.length ? (
              <ul className="space-y-4">
                {savings.activeGoals.map((g) => (
                  <li key={g.id} className="space-y-1">
                    <Link href={`/goals/${g.id}`} className="font-medium underline">{g.name}</Link>
                    <GoalProgress goal={g} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">No active savings goals. <Link href="/goals/new" className="underline">Create one</Link>.</p>
            )}
          </div>
        </div>
      </div>
    </Motion>
  );
}
