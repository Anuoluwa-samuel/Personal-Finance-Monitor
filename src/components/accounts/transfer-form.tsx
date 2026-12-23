"use client";
import { useActionState } from "react";
import { createTransferAction } from "@/app/(app)/accounts/actions";
import { buttonClass, FormMessage, inputClass } from "@/components/ui/field";

export function TransferForm({ accounts, today, idempotencyKey }: { accounts: { id: string; name: string }[]; today: string; idempotencyKey: string }) {
  const [state, action, pending] = useActionState(createTransferAction, null);
  const v = state?.values ?? { fromAccountId: "", toAccountId: "", amount: "", transferDate: today, note: "" };
  const err = state?.fields ?? {};
  const account = (name: "fromAccountId" | "toAccountId", label: string) => (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium">{label}</label>
      <select id={name} name={name} defaultValue={v[name]} className={inputClass} required>
        <option value="">Choose an account</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </select>
      {err[name] ? <p className="text-sm text-expense">{err[name]}</p> : null}
    </div>
  );
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2" noValidate>
      {state?.message ? <div className="sm:col-span-2"><FormMessage kind="error">{state.message}</FormMessage></div> : null}
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {account("fromAccountId", "From")}
      {account("toAccountId", "To")}
      <label className="block space-y-1.5 text-sm font-medium">
        Amount to move (NGN)
        <input name="amount" inputMode="decimal" autoComplete="off" defaultValue={v.amount} className={inputClass} required />
        {err.amount ? <span className="block text-expense">{err.amount}</span> : null}
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Date moved
        <input name="transferDate" type="date" min="2000-01-01" max="2100-12-31" defaultValue={v.transferDate} className={inputClass} required />
        {err.transferDate ? <span className="block text-expense">{err.transferDate}</span> : null}
      </label>
      <label className="block space-y-1.5 text-sm font-medium sm:col-span-2">
        Note (optional)
        <input name="note" maxLength={200} defaultValue={v.note} className={inputClass} />
      </label>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Moving…" : "Move money"}</button>
      </div>
    </form>
  );
}
