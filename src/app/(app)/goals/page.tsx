import Link from "next/link";
import { GoalProgress } from "@/components/goals/goal-progress";
import { buttonClass } from "@/components/ui/field";
import { cardClass, EmptyState, PageHeader } from "@/components/ui/page";
import { Ring } from "@/components/ui/ring";
import { formatDay } from "@/lib/format";
import { listGoals, type GoalDTO } from "@/server/savings";
import { requireUserId } from "@/server/session";

export const metadata = { title: "Savings goals · Ispentit" };

function Card({ g }: { g: GoalDTO }) {
  return (
    <li className={`${cardClass} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold">
            <Link href={`/goals/${g.id}`} className="inline-flex min-h-11 items-center break-words underline">{g.name}</Link>
          </h3>
          <p className="text-sm text-muted">{g.targetDate ? `Target date ${formatDay(g.targetDate)}` : "No target date"}</p>
        </div>
        <Ring percent={g.progress.percent} color={g.progress.reached ? "var(--chart-2)" : "var(--accent)"} />
      </div>
      <GoalProgress goal={g} />
    </li>
  );
}

export default async function GoalsPage() {
  const userId = await requireUserId();
  const all = await listGoals(userId);
  const sections = [
    { title: "Active", items: all.filter((g) => g.status === "active") },
    { title: "Completed", items: all.filter((g) => g.status === "completed") },
    { title: "Archived", items: all.filter((g) => g.status === "archived") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Savings goals"
        description="Contributions here are planning records. They do not move or verify real money, and they are kept separate from your income and expenses."
        actions={<Link href="/goals/new" className={buttonClass}>New goal</Link>}
      />

      {all.length === 0 ? <EmptyState title="No savings goals yet.">Create one for something you are saving towards, such as a laptop, rent or an emergency fund.</EmptyState> : null}

      {sections.filter((s) => s.items.length).map((s) => (
        <section key={s.title} aria-label={`${s.title} goals`} className="space-y-3">
          <h2 className="text-lg font-semibold">{s.title}</h2>
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{s.items.map((g) => <Card key={g.id} g={g} />)}</ul>
        </section>
      ))}
    </div>
  );
}
