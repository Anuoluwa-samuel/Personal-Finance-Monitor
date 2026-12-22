/*
 * Reads a pasted Nigerian bank or wallet alert (SMS, email or app message). Runs on the device; the alert text is
 * not sent or stored. The same file is in the phone app (src/bank-alert.ts): keep them alike.
 */
export type BankAlert = { amount: string; kind: "income" | "expense" | null; description: string; date: string | null };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NUMBER = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)`;
const CURRENCY = String.raw`(?:NGN|₦|\bN(?=\s?\d))`;
const BALANCE = new RegExp(String.raw`\b(?:(?:avail(?:able)?|current|cur|ledger|book|new)\.?\s*)?(?:bal(?:ance)?)\b\.?(?:\s*is)?\s*[:\-=]?\s*${CURRENCY}?\s*-?[\d,]+(?:\.\d+)?(?:\s*(?:CR|DR)\b)?`, "gi");
/** Where a description ends: the next labelled part of the alert, or the end of the line. */
const NEXT_LABEL = String.raw`(?=\s*\b(?:date|dt|time|avail\w*|bal\w*|amt|amount|ref\w*|acc?t?|a\/c)\b\s*[:\-.]|\s*\n|\s*$)`;

const toAmount = (raw: string) => {
  const value = Number(raw.replaceAll(",", ""));
  return value > 0 ? value.toFixed(2) : null;
};

function findAmount(text: string) {
  const labelled = new RegExp(String.raw`\b(?:amt|amount)\b\s*[:\-=]?\s*${CURRENCY}?\s*${NUMBER}`, "i").exec(text);
  const marked = new RegExp(String.raw`${CURRENCY}\s*${NUMBER}`, "i").exec(text);
  const suffixed = new RegExp(String.raw`${NUMBER}\s*(?:DR|CR)\b`, "i").exec(text);
  const found = labelled ?? marked ?? suffixed;
  return found ? toAmount(found[1]) : null;
}

function findKind(text: string): BankAlert["kind"] {
  // The bank's own debit or credit marker wins; wording is only a fallback.
  const marker = /\b(debit(?:ed)?|credit(?:ed)?|DR|CR)\b/i.exec(text) ?? /\d(DR|CR)\b/.exec(text);
  if (marker) return /^d/i.test(marker[1]) ? "expense" : "income";
  if (/\b(received|deposit(?:ed)?|reversal|refund(?:ed)?)\b/i.test(text)) return "income";
  if (/\b(sent|paid|spent|purchase|withdraw(?:al|n)?|transfer(?:red)? to|trf to|payment to)\b/i.test(text)) return "expense";
  return null;
}

function findDescription(text: string) {
  const labelled = new RegExp(String.raw`\b(?:desc(?:ription)?|des|narration|narr|remarks?)\b\s*[:\-.]\s*(\S.*?)${NEXT_LABEL}`, "i").exec(text);
  const worded = /\b((?:to|from|at)\s+[A-Z][^\n.,;]{1,60}?)(?=\s+(?:on|at|was|has|is)\b|\s*[.,;\n]|\s*$)/i.exec(text);
  const found = (labelled?.[1] ?? worded?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  return found ? found[0].toUpperCase() + found.slice(1) : "";
}

/** Nigerian alerts write the day first. Returns YYYY-MM-DD. */
function findDate(text: string) {
  const iso = /\b(20\d\d)-(\d\d)-(\d\d)/.exec(text);
  const dayFirst = /\b(\d{1,2})[\/\-. ](\d{1,2}|[A-Za-z]{3,9})[\/\-. ,]+(\d{4}|\d{2})\b/.exec(text);
  let parts: [number, number, number] | null = iso ? [Number(iso[1]), Number(iso[2]), Number(iso[3])] : null;
  if (!parts && dayFirst) {
    const [, day, month, year] = dayFirst;
    const m = /^\d/.test(month) ? Number(month) : MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
    parts = [year.length === 2 ? 2000 + Number(year) : Number(year), m, Number(day)];
  }
  if (!parts) return null;
  const [y, m, d] = parts;
  const date = new Date(Date.UTC(y, m - 1, d));
  const real = y >= 2000 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return real ? date.toISOString().slice(0, 10) : null;
}

/** Null when no amount can be found. */
export function readBankAlert(input: string): BankAlert | null {
  const text = input.slice(0, 2000);
  const withoutBalance = text.replace(BALANCE, " ");
  const amount = findAmount(withoutBalance);
  if (!amount) return null;
  return { amount, kind: findKind(withoutBalance), description: findDescription(text), date: findDate(text) };
}
