import Link from "next/link";
import { BudgetProgress } from "@/components/budgets/budget-progress";
import { buttonClass } from "@/components/ui/field";
import { Badge, cardClass, EmptyState, PageHeader } from "@/components/ui/page";
import { budgetColor, Ring } from "@/components/ui/ring";
import { formatMonthLong } from "@/lib/format";
import { listBudgets } from "@/server/budgets";
import { requireUserId } from "@/server/session";

export const metadata = { title: "Budgets · Ispentit" };

export default async function BudgetsPage() {
  const userId = await requireUserId();
  const all = await listBudgets(userId);
  const active = all.filter((b) => !b.archived);
  const archived = all.filter((b) => b.archived);

  // The newest active budget is shown wide, with its category limits.
  const card = (b: (typeof all)[number], featured = false) => (
    <li key={b.id} className={`${cardClass} space-y-4 ${featured ? "md:col-span-2" : ""}`}>
      <div className="flex items-center gap-4">
        {b.overall ? <Ring percent={b.overall.percent} color={budgetColor(b.overall.status)} size={featured ? 112 : 80} /> : null}
        <div className="min-w-0">
          <h3 className="text-xl font-semibold">
            <Link href={`/budgets/${b.id}`} className="inline-flex min-h-11 items-center underline">{formatMonthLong(b.month)}</Link>
            {b.archived ? <Badge>Archived</Badge> : null}
          </h3>
          <p className="text-sm text-muted">{b.lines.length} category {b.lines.length === 1 ? "limit" : "limits"}</p>
        </div>
      </div>
      {b.overall ? <BudgetProgress label="Overall" p={b.overall} /> : <p className="text-sm text-muted">Category limits only. Total spent in the month: see details.</p>}
      {featured && b.lines.length ? (
        <ul className="grid gap-5 border-t border-border pt-4 md:grid-cols-2">
          {b.lines.map((l) => (
            <li key={l.categoryId}>
              <BudgetProgress label={l.categoryArchived ? `${l.categoryName} (archived)` : l.categoryName} p={l} />
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        description="Monthly spending limits. Progress counts expenses only and updates as you add, edit or delete transactions."
        actions={<Link href="/budgets/new" className={buttonClass}>New budget</Link>}
      />

      {all.length === 0 ? <EmptyState title="No budgets yet.">Create one to see how spending compares with a limit you choose.</EmptyState> : null}

      {active.length ? (
        <section aria-labelledby="active" className="space-y-3">
          <h2 id="active" className="sr-only">Active budgets</h2>
          <ul className="grid items-start gap-4 md:grid-cols-2">{active.map((b, i) => card(b, i === 0))}</ul>
        </section>
      ) : null}
      {archived.length ? (
        <section aria-labelledby="hist" className="space-y-3">
          <h2 id="hist" className="text-lg font-semibold">Archived budgets</h2>
          <ul className="grid items-start gap-4 md:grid-cols-2">{archived.map((b) => card(b))}</ul>
        </section>
      ) : null}
    </div>
  );
}
