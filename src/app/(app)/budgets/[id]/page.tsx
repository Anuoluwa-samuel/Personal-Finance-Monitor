import Link from "next/link";
import { notFound } from "next/navigation";
import { BudgetProgress } from "@/components/budgets/budget-progress";
import { DeleteButton } from "@/components/transactions/delete-button";
import { secondaryButtonClass } from "@/components/ui/field";
import { cardClass } from "@/components/ui/page";
import { Ring } from "@/components/ui/ring";
import { AppError } from "@/lib/errors";
import { formatMonthLong, money } from "@/lib/format";
import { getBudget } from "@/server/budgets";
import { requireUserId } from "@/server/session";
import { archiveBudgetAction } from "../actions";

export const metadata = { title: "Budget · Ispentit" };

export default async function BudgetPage({ params }: PageProps<"/budgets/[id]">) {
  const { id } = await params;
  const userId = await requireUserId();
  const b = await getBudget(userId, id).catch((e) => {
    if (e instanceof AppError || e?.name === "ZodError") notFound();
    throw e;
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/budgets" className="text-sm underline">← Budgets</Link>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-lg bg-gradient-to-br from-hero to-hero-2 p-6 text-white">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {formatMonthLong(b.month)} budget
            {b.archived ? <span className="ml-2 rounded-full bg-highlight px-2.5 py-0.5 align-middle text-xs font-medium text-highlight-foreground">Archived</span> : null}
          </h1>
          <p className="max-w-prose text-white/85">
            Total spent in the month: <strong className="text-2xl text-white">{money(b.totalSpent)}</strong> (all expense categories; income is never counted).
          </p>
        </div>
        {b.overall ? <Ring percent={b.overall.percent} color="var(--highlight)" size={120} /> : null}
      </header>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Progress">
        <div className={`${cardClass} sm:col-span-2`}>
          {b.overall ? <BudgetProgress label="Overall" p={b.overall} /> : <p className="text-sm text-muted">No overall limit. Only the category limits below apply.</p>}
        </div>
        {b.lines.map((l) => (
          <div key={l.categoryId} className={cardClass}>
            <BudgetProgress label={l.categoryArchived ? `${l.categoryName} (archived)` : l.categoryName} p={l} />
          </div>
        ))}
      </section>

      {!b.archived ? (
        <div className="flex flex-wrap gap-3">
          <Link href={`/budgets/${b.id}/edit`} className={secondaryButtonClass}>Edit limits</Link>
          <DeleteButton
            action={archiveBudgetAction.bind(null, b.id)}
            triggerLabel="Archive"
            confirmLabel="Yes, archive"
            cancelLabel="Cancel"
            title="Archive this budget?"
            body="It moves to your archived budgets and keeps its figures as history. You can then create a new budget for the same month."
          />
        </div>
      ) : null}
    </div>
  );
}
