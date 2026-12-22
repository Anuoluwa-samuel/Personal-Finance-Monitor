"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { buttonClass, FormMessage, inputClass, secondaryButtonClass } from "@/components/ui/field";
import { readBankAlert } from "@/lib/bank-alert";
import { suggestCategory, type CategoryHistory } from "@/lib/category-suggestion";
import type { FormState } from "@/server/form";

export type CategoryOption = { id: string; name: string; type: "income" | "expense" };

type Initial = {
  kind: "income" | "expense";
  amount: string;
  description: string;
  categoryId: string;
  accountId: string;
  transactionDate: string;
  notes: string;
};

export function TransactionForm({
  action,
  categories,
  accounts,
  initial,
  submitLabel,
  cancelHref,
  idempotencyKey,
  history = [],
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  categories: CategoryOption[];
  accounts: { id: string; name: string }[];
  initial: Initial;
  submitLabel: string;
  cancelHref: string;
  /** Present only when creating: makes an accidental double submit safe. */
  idempotencyKey?: string;
  /** Past entries to suggest a category from. Given only when creating. */
  history?: CategoryHistory[];
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const v = state?.values ?? initial;
  const [kind, setKind] = useState<"income" | "expense">((v.kind as "income" | "expense") || "expense");
  const [categoryId, setCategoryId] = useState(v.categoryId);
  const options = categories.filter((c) => c.type === kind);
  const [typed, setTyped] = useState(v.description);
  // A suggestion fills the box only until the person chooses a category themselves.
  const suggestion = categoryId ? null : suggestCategory(history, typed, kind);
  const suggested = options.some((c) => c.id === suggestion) ? suggestion : null;
  const err = state?.fields ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const [alertNote, setAlertNote] = useState("");

  function chooseKind(k: "income" | "expense") {
    setKind(k);
    if (categories.find((c) => c.id === categoryId)?.type !== k) setCategoryId("");
  }

  function fillFrom(text: string) {
    const found = text.trim() ? readBankAlert(text) : null;
    if (!found) return setAlertNote(text.trim() ? "No amount found in that text." : "");
    if (found.kind) chooseKind(found.kind);
    const set = (name: string, value: string | null) => {
      const input = formRef.current?.elements.namedItem(name);
      if (value && input instanceof HTMLInputElement) input.value = value;
    };
    set("amount", found.amount);
    set("description", found.description);
    if (found.description) setTyped(found.description);
    set("transactionDate", found.date);
    setAlertNote("Filled in from the alert. Check it, check the category, then save.");
  }

  const field = (name: string) => ({
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `${name}-error` : undefined,
  });
  const errorText = (name: string) =>
    err[name] ? (
      <p id={`${name}-error`} className="text-sm text-expense">
        {err[name]}
      </p>
    ) : null;

  return (
    <form ref={formRef} action={formAction} className="space-y-5" noValidate>
      {state?.message ? <FormMessage kind="error">{state.message}</FormMessage> : null}
      {idempotencyKey ? <input type="hidden" name="idempotencyKey" value={idempotencyKey} /> : null}

      {/* Only when adding. The box has no name, so the alert itself is never submitted. */}
      {idempotencyKey ? (
        <div className="space-y-1.5">
          <label htmlFor="bankAlert" className="block text-sm font-medium">
            Paste a bank alert <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea id="bankAlert" rows={3} maxLength={2000} className={inputClass} placeholder="Amt: NGN5,000.00 DR …" onChange={(e) => fillFrom(e.target.value)} />
          <p role="status" className="text-sm text-muted">{alertNote || "It is read on your device and not saved."}</p>
        </div>
      ) : null}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Type</legend>
        <div className="flex gap-3">
          {(["expense", "income"] as const).map((k) => (
            <label
              key={k}
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-base ${
                kind === k ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface"
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => chooseKind(k)}
                className="sr-only"
              />
              {k === "expense" ? "Expense" : "Income"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor="amount" className="block text-sm font-medium">
          Amount (NGN)
        </label>
        <input id="amount" name="amount" inputMode="decimal" autoComplete="off" defaultValue={v.amount} className={inputClass} placeholder="1500.00" required {...field("amount")} />
        {errorText("amount")}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-medium">
          Description
        </label>
        <input id="description" name="description" maxLength={200} defaultValue={v.description} onChange={(e) => setTyped(e.target.value)} className={inputClass} required {...field("description")} />
        {errorText("description")}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="categoryId" className="block text-sm font-medium">
          Category
        </label>
        <select id="categoryId" name="categoryId" value={categoryId || suggested || ""} onChange={(e) => setCategoryId(e.target.value)} className={inputClass} required {...field("categoryId")}>
          <option value="">Choose a category</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {suggested ? <p className="text-sm text-muted">Suggested from your past entries.</p> : null}
        {errorText("categoryId")}
      </div>

      {accounts.length > 0 ? (
        <div className="space-y-1.5">
          <label htmlFor="accountId" className="block text-sm font-medium">
            Account <span className="font-normal text-muted">(optional)</span>
          </label>
          <select id="accountId" name="accountId" defaultValue={v.accountId ?? ""} className={inputClass} {...field("accountId")}>
            <option value="">No account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          {errorText("accountId")}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="transactionDate" className="block text-sm font-medium">
          Date
        </label>
        <input id="transactionDate" name="transactionDate" type="date" min="2000-01-01" max="2100-12-31" defaultValue={v.transactionDate} className={inputClass} required {...field("transactionDate")} />
        {errorText("transactionDate")}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="notes" className="block text-sm font-medium">
          Notes <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="notes" name="notes" rows={3} maxLength={1000} defaultValue={v.notes} className={inputClass} {...field("notes")} />
        {errorText("notes")}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link href={cancelHref} className={secondaryButtonClass}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
