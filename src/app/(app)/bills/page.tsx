import Link from "next/link";
import { cardClass, EmptyState, PageHeader } from "@/components/ui/page";
import { formatDay, money } from "@/lib/format";
import { requireUserId } from "@/server/session";
import { DAYS_AHEAD, getUpcoming } from "@/server/upcoming";

export const metadata = { title: "Upcoming bills · Ispentit" };

export default async function BillsPage() {
  const u = await getUpcoming(await requireUserId());
  const m = (v: string) => money(v, u.currency);
  const days = [...new Set(u.items.map((i) => i.date))];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upcoming bills"
        description={
          <>
            The next {DAYS_AHEAD} days, from your <Link href="/recurring" className="underline">recurring items</Link> and{" "}
            <Link href="/debts" className="underline">debts with a due date</Link>. It assumes expected money arrives.
          </>
        }
      />
      {u.items.length === 0 ? (
        <EmptyState title="Nothing is coming up.">Add a recurring item, such as rent or data, to see it here.</EmptyState>
      ) : (
        <>
          <p role="status" className="rounded-lg border border-border bg-highlight p-4 text-highlight-foreground">
            You have {m(u.balance)} recorded. {m(u.out)} is due out and {m(u.in)} is expected in.{" "}
            <strong>{u.shortOn ? (u.shortOn <= u.today ? "Your balance does not cover what is due now." : `Your balance would run short on ${formatDay(u.shortOn)}.`) : "Your balance covers it."}</strong>
          </p>
          <ol className="space-y-4">
            {days.map((date) => (
              <li key={date} className={`${cardClass} space-y-2`}>
                <h2 className="font-semibold">
                  {formatDay(date)}
                  {date < u.today ? " · overdue" : date === u.today ? " · today" : ""}
                </h2>
                <ul className="divide-y divide-border">
                  {u.items.filter((i) => i.date === date).map((i, n) => (
                    <li key={n} className="flex flex-wrap items-center justify-between gap-3 py-2">
                      <span>
                        <span className="block">{i.label}</span>
                        <span className={`block text-sm ${i.after.startsWith("-") ? "text-expense" : "text-muted"}`}>Balance after: {m(i.after)}</span>
                      </span>
                      <span className={`font-medium tabular-nums ${i.kind === "in" ? "text-income" : "text-expense"}`}>{i.kind === "in" ? "+" : "−"}{m(i.amount)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
