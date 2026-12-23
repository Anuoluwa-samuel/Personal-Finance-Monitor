import Link from "next/link";
import { AccountForm } from "@/components/accounts/account-form";
import { Transfers } from "@/components/accounts/transfers";
import { secondaryButtonClass } from "@/components/ui/field";
import { money } from "@/lib/format";
import { Badge, cardClass, EmptyState, PageHeader } from "@/components/ui/page";
import { listAccounts } from "@/server/accounts";
import { requireUserId } from "@/server/session";
import { createAccountAction, setAccountArchivedAction } from "./actions";

export const metadata = { title: "Accounts · Ispentit" };

export default async function AccountsPage() {
  const userId = await requireUserId();
  const accounts = await listAccounts(userId);
  return (
    <div className="space-y-8">
      <PageHeader
        title="Accounts"
        description="Optional. Use accounts to see how much each wallet or bank account holds according to what you recorded. A balance here is opening balance + income − expenses recorded against the account, adjusted for money you moved; it is not read from your bank and may differ from it."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {accounts.length === 0 ? (
          <EmptyState title="No accounts yet.">Transactions without an account still count in your overall recorded balance.</EmptyState>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {accounts.map((a) => (
              <li key={a.id} className={`flex flex-col gap-4 rounded-lg p-5 ${a.archived ? "border border-border bg-surface" : "bg-gradient-to-br from-hero to-hero-2 text-white"}`}>
                <div>
                  <p className="text-lg font-medium">
                    {a.name} {a.archived ? <Badge>Archived</Badge> : null}
                  </p>
                  <p className="mt-2 break-words text-3xl font-semibold tabular-nums tracking-tight">{money(a.balance)}</p>
                  <p className={`mt-1 text-sm ${a.archived ? "text-muted" : "text-white/80"}`}>
                    Opening {money(a.openingBalance)} · {a.transactionCount} {a.transactionCount === 1 ? "transaction" : "transactions"}
                  </p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  {!a.archived ? <Link href={`/accounts/${a.id}/edit`} className={secondaryButtonClass}>Edit<span className="sr-only"> {a.name}</span></Link> : null}
                  <form action={setAccountArchivedAction.bind(null, a.id, !a.archived)}>
                    <button type="submit" className={secondaryButtonClass}>{a.archived ? "Restore" : "Archive"}<span className="sr-only"> {a.name}</span></button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby="add" className={`${cardClass} space-y-3`}>
          <h2 id="add" className="text-lg font-semibold">Add an account</h2>
          <AccountForm action={createAccountAction} initial={{ name: "", openingBalance: "" }} submitLabel="Add account" />
        </section>
      </div>

      <Transfers userId={userId} accounts={accounts.filter((a) => !a.archived)} />
    </div>
  );
}
