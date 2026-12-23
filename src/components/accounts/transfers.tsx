import { randomUUID } from "node:crypto";
import { deleteTransferAction } from "@/app/(app)/accounts/actions";
import { secondaryButtonClass } from "@/components/ui/field";
import { cardClass } from "@/components/ui/page";
import { formatDay, money } from "@/lib/format";
import { todayIn } from "@/server/domain/periods";
import { getPreferences } from "@/server/preferences";
import { listTransfers } from "@/server/transfers";
import { TransferForm } from "./transfer-form";

export async function Transfers({ userId, accounts }: { userId: string; accounts: { id: string; name: string }[] }) {
  const [transfers, prefs] = await Promise.all([listTransfers(userId), getPreferences(userId)]);
  return (
    <section aria-labelledby="move" className={`${cardClass} space-y-4`}>
      <div>
        <h2 id="move" className="text-lg font-semibold">Move money between accounts</h2>
        <p className="text-sm text-muted">It changes both balances and is not counted as income or spending.</p>
      </div>
      {accounts.length < 2 ? (
        <p className="text-muted">Add two accounts to move money between them.</p>
      ) : (
        <TransferForm accounts={accounts} today={todayIn(prefs.timezone, new Date())} idempotencyKey={randomUUID()} />
      )}
      {transfers.length ? (
        <ul className="divide-y divide-border" aria-label="Transfers">
          {transfers.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span>
                <span className="block font-medium">{t.fromName} → {t.toName}</span>
                <span className="block text-sm text-muted">{formatDay(t.transferDate)}{t.note ? ` · ${t.note}` : ""}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="tabular-nums">{money(t.amount)}</span>
                <form action={deleteTransferAction.bind(null, t.id)}>
                  <button type="submit" className={secondaryButtonClass}>Delete<span className="sr-only"> transfer from {t.fromName} to {t.toName}</span></button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
