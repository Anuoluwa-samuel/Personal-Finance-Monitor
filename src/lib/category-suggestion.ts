/*
 * Picks a category for a new transaction from how the person filed similar descriptions before. The same file is in
 * the phone app (src/category-suggestion.ts): keep them alike.
 */
export type CategoryHistory = { description: string; kind: "income" | "expense"; categoryId: string };

/** Words that say how money moved, not what it was for. */
const IGNORED = new Set("the and for from pos web atm ussd nip trf tfr transfer purchase payment paid pay sent received ref via bank txn debit credit".split(" "));

const normalise = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (text: string) => new Set(normalise(text).split(" ").filter((w) => w.length >= 3 && !/\d/.test(w) && !IGNORED.has(w)));

/** `history` is newest first. Null when nothing similar has been recorded. */
export function suggestCategory(history: CategoryHistory[], description: string, kind: "income" | "expense"): string | null {
  const wanted = normalise(description);
  if (!wanted) return null;
  const same = history.filter((h) => h.kind === kind);
  const exact = same.find((h) => normalise(h.description) === wanted);
  if (exact) return exact.categoryId;

  const mine = words(description);
  const scores = new Map<string, number>(); // in order of most recent use, so a tie goes to the newer one
  for (const h of same) {
    const shared = [...words(h.description)].filter((w) => mine.has(w)).length;
    if (shared) scores.set(h.categoryId, (scores.get(h.categoryId) ?? 0) + shared);
  }
  let best: string | null = null;
  for (const [id, score] of scores) if (best === null || score > scores.get(best)!) best = id;
  return best;
}
