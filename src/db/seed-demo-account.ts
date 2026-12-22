// Development only: creates (or resets) a ready-to-use demo account with six months of realistic data.
// Usage: npm run db:seed-demo-account        Refuses to run in production.
//
// Demo login (local development only, not a real account):
//   email:    demo@ispentit.test
//   password: demo-password-2026
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { category, transactions, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { createAccount } from "@/server/accounts";
import { createBudget } from "@/server/budgets";
import { createCategory } from "@/server/categories";
import { minorToDecimal } from "@/server/domain/money";
import { addDays, addMonths, lastOfMonth, todayIn } from "@/server/domain/periods";
import { createRule, generateOccurrences } from "@/server/recurring";
import { addContribution, completeGoal, createGoal } from "@/server/savings";
import { ensureSystemCategories } from "./seed-categories";

const EMAIL = "demo@ispentit.test";
const PASSWORD = "demo-password-2026";
const NAIRA = (n: number) => BigInt(Math.round(n * 100));

/** Small deterministic PRNG so the demo data is the same every time. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed demo data in production");
  await ensureSystemCategories();

  // Reset: deleting the user cascades through every table.
  await db.delete(user).where(eq(user.email, EMAIL));
  await auth.api.signUpEmail({ body: { email: EMAIL, password: PASSWORD, name: "Ada Demo" } });
  const [u] = await db.update(user).set({ emailVerified: true }).where(eq(user.email, EMAIL)).returning();

  const today = todayIn("Africa/Lagos", new Date());
  const sys = new Map((await db.select().from(category)).filter((c) => c.userId === null).map((c) => [`${c.type}:${c.name}`, c.id]));
  const cat = (type: "income" | "expense", name: string) => sys.get(`${type}:${name}`)!;

  const bank = await createAccount(u.id, { name: "GTBank", openingBalance: "150000" });
  const cash = await createAccount(u.id, { name: "Cash", openingBalance: "5000" });
  const pets = await createCategory(u.id, { type: "expense", name: "Pets", icon: "heart", color: "#6b3fa0" });

  // ---- six months of transactions -------------------------------------------------------------------------------
  const r = rng(2026);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const between = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  type Row = { kind: "income" | "expense"; minor: bigint; date: string; categoryId: string; accountId: string | null; description: string };
  const rows: Row[] = [];
  const thisMonth = today.slice(0, 7) + "-01";

  for (let back = 5; back >= 0; back--) {
    const first = addMonths(thisMonth, -back);
    const last = back === 0 ? today : lastOfMonth(first);
    const day = (d: number) => first.slice(0, 8) + String(Math.min(d, Number(last.slice(8)))).padStart(2, "0");
    const inRange = (d: string) => d <= last;

    if (inRange(day(25))) rows.push({ kind: "income", minor: NAIRA(450000), date: day(25), categoryId: cat("income", "Salary"), accountId: bank, description: "Monthly salary" });
    if (inRange(day(12)) && r() < 0.6) rows.push({ kind: "income", minor: NAIRA(between(40, 160) * 1000), date: day(12), categoryId: cat("income", "Freelance income"), accountId: bank, description: "Freelance project" });
    if (inRange(day(3))) rows.push({ kind: "expense", minor: NAIRA(120000), date: day(3), categoryId: cat("expense", "Housing"), accountId: bank, description: "Rent" });
    if (inRange(day(5))) rows.push({ kind: "expense", minor: NAIRA(between(14, 22) * 1000), date: day(5), categoryId: cat("expense", "Utilities"), accountId: bank, description: "Electricity" });
    if (inRange(day(8))) rows.push({ kind: "expense", minor: NAIRA(5500), date: day(8), categoryId: cat("expense", "Subscriptions"), accountId: bank, description: "Streaming" });
    if (inRange(day(9))) rows.push({ kind: "expense", minor: NAIRA(18000), date: day(9), categoryId: cat("expense", "Utilities"), accountId: bank, description: "Internet" });

    for (let d = 1; d <= Number(last.slice(8)); d++) {
      const date = day(d);
      const dow = new Date(date + "T00:00:00Z").getUTCDay();
      if (dow === 6 && r() < 0.8) rows.push({ kind: "expense", minor: NAIRA(between(18, 45) * 1000), date, categoryId: cat("expense", "Food and groceries"), accountId: bank, description: pick(["Supermarket", "Open market", "Groceries"]) });
      if (r() < 0.45) rows.push({ kind: "expense", minor: NAIRA(between(8, 35) * 100), date, categoryId: cat("expense", "Food and groceries"), accountId: cash, description: pick(["Lunch", "Snacks", "Coffee", "Breakfast"]) });
      if (dow >= 1 && dow <= 5 && r() < 0.5) rows.push({ kind: "expense", minor: NAIRA(between(6, 30) * 100), date, categoryId: cat("expense", "Transport"), accountId: cash, description: pick(["Ride to work", "Bus fare", "Fuel top-up"]) });
      if (r() < 0.05) rows.push({ kind: "expense", minor: NAIRA(between(10, 60) * 1000), date, categoryId: cat("expense", "Shopping"), accountId: bank, description: pick(["Clothes", "Shoes", "Home items"]) });
      if (r() < 0.04) rows.push({ kind: "expense", minor: NAIRA(between(5, 25) * 1000), date, categoryId: cat("expense", "Entertainment"), accountId: bank, description: pick(["Cinema", "Concert", "Games"]) });
      if (r() < 0.02) rows.push({ kind: "expense", minor: NAIRA(between(8, 40) * 1000), date, categoryId: cat("expense", "Health"), accountId: bank, description: pick(["Pharmacy", "Clinic visit"]) });
      if (r() < 0.04) rows.push({ kind: "expense", minor: NAIRA(between(3, 12) * 1000), date, categoryId: pets.id, accountId: cash, description: pick(["Pet food", "Vet", "Pet supplies"]) });
    }
  }
  const valid = rows.filter((x) => x.date <= today);
  for (let i = 0; i < valid.length; i += 500) {
    await db.insert(transactions).values(
      valid.slice(i, i + 500).map((x) => ({
        userId: u.id, kind: x.kind, amount: minorToDecimal(x.minor), description: x.description,
        categoryId: x.categoryId, accountId: x.accountId, transactionDate: x.date,
      })),
    );
  }

  // ---- budgets: this month and the two before (history) ---------------------------------------------------------
  for (const back of [2, 1, 0]) {
    await createBudget(u.id, {
      month: addMonths(thisMonth, -back).slice(0, 7),
      overallLimit: "420000",
      lines: [
        { categoryId: cat("expense", "Food and groceries"), limit: "135000" },
        { categoryId: cat("expense", "Transport"), limit: "30000" },
        { categoryId: cat("expense", "Shopping"), limit: "70000" },
        { categoryId: cat("expense", "Entertainment"), limit: "30000" },
      ],
    });
  }

  // ---- savings goals ---------------------------------------------------------------------------------------------
  const laptop = await createGoal(u.id, { name: "New laptop", target: "450000", startingAmount: "50000", targetDate: addDays(today, 150) });
  for (const [back, amt] of [[4, "40000"], [3, "35000"], [2, "50000"], [1, "30000"], [0, "25000"]] as const) {
    await addContribution(u.id, laptop, { amount: amt, contributedOn: addMonths(thisMonth, -back).slice(0, 8) + "15", note: back === 0 ? "This month" : null });
  }
  const emergency = await createGoal(u.id, { name: "Emergency fund", target: "1500000", startingAmount: "200000" });
  for (const [back, amt] of [[3, "60000"], [1, "45000"]] as const) {
    await addContribution(u.id, emergency, { amount: amt, contributedOn: addMonths(thisMonth, -back).slice(0, 8) + "20" });
  }
  const phone = await createGoal(u.id, { name: "Phone upgrade", target: "180000", startingAmount: "30000" });
  await addContribution(u.id, phone, { amount: "150000", contributedOn: addMonths(thisMonth, -3).slice(0, 8) + "10", note: "Done!" });
  await completeGoal(u.id, phone);

  // ---- recurring rules (some are due, so planned items are waiting to be confirmed) ------------------------------
  await createRule(u.id, { kind: "expense", amount: "120000", description: "Rent", categoryId: cat("expense", "Housing"), accountId: bank, frequency: "monthly", intervalCount: 1, startDate: addMonths(thisMonth, -1).slice(0, 8) + "03" });
  await createRule(u.id, { kind: "expense", amount: "5500", description: "Streaming", categoryId: cat("expense", "Subscriptions"), accountId: bank, frequency: "monthly", intervalCount: 1, startDate: addMonths(thisMonth, -1).slice(0, 8) + "08" });
  await createRule(u.id, { kind: "income", amount: "450000", description: "Monthly salary", categoryId: cat("income", "Salary"), accountId: bank, frequency: "monthly", intervalCount: 1, startDate: addMonths(thisMonth, 0).slice(0, 8) + "25" });
  await generateOccurrences({ userId: u.id });

  console.info(`Demo account ready: ${valid.length} transactions, 2 accounts, 3 budgets, 3 goals, 3 recurring rules.`);
  console.info(`Sign in with ${EMAIL} (password is in src/db/seed-demo-account.ts).`);
}

main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
