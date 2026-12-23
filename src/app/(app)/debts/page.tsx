import { DebtForm, RepaymentForm } from "@/components/debts/forms";
import { Badge, cardClass, EmptyState, PageHeader } from "@/components/ui/page";
import { formatDay, money } from "@/lib/format";
import { listDebts, type DebtDTO } from "@/server/debts";
import { decimalToMinor, minorToDecimal } from "@/server/domain/money";
import { todayIn } from "@/server/domain/periods";
import { getPreferences } from "@/server/preferences";
import { requireUserId } from "@/server/session";
import { deleteDebtAction, deleteRepaymentAction } from "./actions";

export const metadata = { title: "Debts · Ispentit" };

const total = (list: DebtDTO[], direction: DebtDTO["direction"]) => minorToDecimal(list.filter((d) => d.direction === direction).reduce((s, d) => s + decimalToMinor(d.left), 0n));

export default async function DebtsPage() {
  const userId = await requireUserId();
  const [debts, prefs] = await Promise.all([listDebts(userId), getPreferences(userId)]);
  const today = todayIn(prefs.timezone, new Date());
  const small = "inline-flex min-h-11 items-center text-sm underline";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Debts and loans"
        description={`Owed to you: ${money(total(debts, "owed_to_me"))}. You owe: ${money(total(debts, "i_owe"))}. These are notes to keep track: they change no balance and are not counted as income or spending.`}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {debts.length === 0 ? (
          <EmptyState title="Nothing owed either way.">Add money you lent or borrowed to keep track of it.</EmptyState>
        ) : (
          <ul className="space-y-4">
            {debts.map((d) => {
              const settled = d.left === "0.00";
              return (
                <li key={d.id} className={`${cardClass} space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-medium">
                        {d.direction === "owed_to_me" ? `${d.person} owes you` : `You owe ${d.person}`}{" "}
                        {settled ? <Badge>Settled</Badge> : d.dueDate && d.dueDate < today ? <Badge>Overdue</Badge> : null}
                      </p>
                      <p className="text-sm text-muted">
                        {money(d.amount)} on {formatDay(d.debtDate)}
                        {d.dueDate ? ` · due ${formatDay(d.dueDate)}` : ""}
                        {d.note ? ` · ${d.note}` : ""}
                      </p>
                    </div>
                    <p className="text-2xl font-semibold tabular-nums">{money(d.left)}</p>
                  </div>
                  {d.repayments.length ? (
                    <ul className="text-sm">
                      {d.repayments.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center gap-3">
                          <span>Repaid {money(p.amount)} on {formatDay(p.paidDate)}</span>
                          <form action={deleteRepaymentAction.bind(null, p.id)}>
                            <button type="submit" className={small}>Undo<span className="sr-only"> repayment of {money(p.amount)}</span></button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {settled ? null : <RepaymentForm key={d.left} debtId={d.id} person={d.person} left={d.left} today={today} />}
                  <form action={deleteDebtAction.bind(null, d.id)}>
                    <button type="submit" className={`${small} text-expense`}>Delete<span className="sr-only"> debt with {d.person}</span></button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
        <section aria-labelledby="add" className={`${cardClass} space-y-3`}>
          <h2 id="add" className="text-lg font-semibold">Add a debt or loan</h2>
          <DebtForm key={debts.length} today={today} />
        </section>
      </div>
    </div>
  );
}
