"use client";
import { useActionState } from "react";
import { addRepaymentAction, createDebtAction } from "@/app/(app)/debts/actions";
import { buttonClass, FormMessage, inputClass, secondaryButtonClass } from "@/components/ui/field";

export function DebtForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(createDebtAction, null);
  const v = state?.values ?? { direction: "owed_to_me", person: "", amount: "", debtDate: today, dueDate: "", note: "" };
  const err = state?.fields ?? {};
  const input = (name: "person" | "amount" | "debtDate" | "dueDate" | "note", label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium">{label}</label>
      <input id={name} name={name} defaultValue={v[name]} className={inputClass} {...extra} />
      {err[name] ? <p className="text-sm text-expense">{err[name]}</p> : null}
    </div>
  );
  return (
    <form action={action} className="space-y-3" noValidate>
      {state?.message ? <FormMessage kind="error">{state.message}</FormMessage> : null}
      <div className="space-y-1.5">
        <label htmlFor="direction" className="block text-sm font-medium">Who owes</label>
        <select id="direction" name="direction" defaultValue={v.direction} className={inputClass}>
          <option value="owed_to_me">They owe me</option>
          <option value="i_owe">I owe them</option>
        </select>
      </div>
      {input("person", "Name", { maxLength: 60 })}
      {input("amount", "Amount (NGN)", { inputMode: "decimal", autoComplete: "off" })}
      {input("debtDate", "Date", { type: "date", min: "2000-01-01", max: "2100-12-31" })}
      {input("dueDate", "Due date (optional)", { type: "date", min: "2000-01-01", max: "2100-12-31" })}
      {input("note", "Note (optional)", { maxLength: 200 })}
      <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Saving…" : "Add debt"}</button>
    </form>
  );
}

export function RepaymentForm({ debtId, person, left, today }: { debtId: string; person: string; left: string; today: string }) {
  const [state, action, pending] = useActionState(addRepaymentAction.bind(null, debtId), null);
  const v = state?.values ?? { amount: left, paidDate: today };
  return (
    <form action={action} className="flex flex-wrap items-end gap-3" noValidate>
      {state?.message ? <div className="w-full"><FormMessage kind="error">{state.message}</FormMessage></div> : null}
      <div className="space-y-1">
        <label htmlFor={`pay-${debtId}`} className="block text-sm">Repaid amount<span className="sr-only"> for {person}</span></label>
        <input id={`pay-${debtId}`} name="amount" inputMode="decimal" defaultValue={v.amount} className={`${inputClass} !w-40`} />
      </div>
      <div className="space-y-1">
        <label htmlFor={`on-${debtId}`} className="block text-sm">On<span className="sr-only"> (date repaid to or by {person})</span></label>
        <input id={`on-${debtId}`} name="paidDate" type="date" defaultValue={v.paidDate} className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className={secondaryButtonClass}>Record repayment</button>
    </form>
  );
}
