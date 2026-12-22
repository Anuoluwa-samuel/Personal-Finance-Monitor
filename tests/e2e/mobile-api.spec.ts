import { randomUUID } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { request as playwrightRequest } from "@playwright/test";
import { BASE_URL, PASSWORD } from "./env";
import { apiSession, categoryId, expect, randomIp, sql, test, userIdOf } from "./helpers";

/** A client with its own empty cookie jar, like the phone app. */
const newClient = () => playwrightRequest.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });

test("the phone app signs in with a token, reads, writes and signs out without cookies or an Origin", async ({ request }) => {
  const email = await apiSession(request, "phone");
  const signIn = await (await newClient()).post("/api/auth/sign-in/email", { data: { email, password: PASSWORD } });
  expect(signIn.status()).toBe(200);
  const token = signIn.headers()["set-auth-token"];
  expect(token).toBeTruthy();

  const app = await newClient();
  const headers = { authorization: `Bearer ${token}` };
  for (const path of ["/api/dashboard", "/api/accounts", "/api/categories", "/api/transactions"]) {
    expect((await app.get(path, { headers })).status(), path).toBe(200);
  }
  const created = await app.post("/api/transactions", {
    headers,
    data: { kind: "expense", amount: "1250.50", description: "Phone lunch", categoryId: await categoryId("Food and groceries", "expense"), transactionDate: "2026-01-15", idempotencyKey: randomUUID() },
  });
  expect(created.status()).toBe(201);
  expect((await (await app.get("/api/transactions", { headers })).json()).items[0].description).toBe("Phone lunch");

  expect((await app.post("/api/auth/sign-out", { headers, data: {} })).status()).toBe(200);
  expect((await app.get("/api/dashboard", { headers })).status()).toBe(401);
});

test("bad tokens are refused, browsers never receive one, and cookies keep the origin check", async ({ request }) => {
  const email = await apiSession(request, "phone");
  const data = { email, password: PASSWORD };
  const browserLike = await (await newClient()).post("/api/auth/sign-in/email", { data, headers: { origin: BASE_URL, "sec-fetch-mode": "cors", "sec-fetch-site": "same-origin" } });
  expect(browserLike.status()).toBe(200);
  expect(browserLike.headers()["set-auth-token"]).toBeUndefined();

  const token = (await (await newClient()).post("/api/auth/sign-in/email", { data })).headers()["set-auth-token"];
  const app = await newClient();
  for (const bad of ["not-a-token", `${token.split(".")[0]}`, `${token.split(".")[0]}.wrong`]) {
    expect((await app.get("/api/dashboard", { headers: { authorization: `Bearer ${bad}` } })).status()).toBe(401);
  }
  for (const path of ["/api/dashboard", "/api/accounts", "/api/categories"]) expect((await app.get(path)).status()).toBe(401);

  // `request` holds a session cookie: adding an Authorization header must not switch the CSRF check off.
  const forged = await request.post("/api/transactions", { data: {}, headers: { origin: "http://evil.example", authorization: "Bearer anything" } });
  expect(forged.status()).toBe(403);
});

test("the phone app edits and deletes entries, reads budgets and goals, and adds savings only to its own goal", async ({ request }) => {
  const email = await apiSession(request, "phone");
  const other = await apiSession(await newClient(), "phone-other");
  const goalFor = async (who: string) => {
    const [row] = await sql`insert into savings_goal (user_id, name, target, starting_amount) values (${await userIdOf(who)}, 'Laptop', 1000, 100) returning id`;
    return row.id as string;
  };
  const [mine, theirs] = [await goalFor(email), await goalFor(other)];

  const token = (await (await newClient()).post("/api/auth/sign-in/email", { data: { email, password: PASSWORD } })).headers()["set-auth-token"];
  const app = await newClient();
  const headers = { authorization: `Bearer ${token}` };

  const data = { kind: "expense", amount: "10", description: "Before", categoryId: await categoryId("Food and groceries", "expense"), transactionDate: "2026-01-15" };
  const { id } = await (await app.post("/api/transactions", { headers, data })).json();
  expect((await app.patch(`/api/transactions/${id}`, { headers, data: { description: "After" } })).status()).toBe(200);
  expect((await (await app.get(`/api/transactions/${id}`, { headers })).json()).description).toBe("After");
  expect((await app.delete(`/api/transactions/${id}`, { headers })).status()).toBe(200);
  expect((await app.get(`/api/transactions/${id}`, { headers })).status()).toBe(404);

  expect(await (await app.get("/api/budgets", { headers })).json()).toEqual([]);
  expect((await (await app.get("/api/goals", { headers })).json()).map((g: { id: string }) => g.id)).toEqual([mine]);
  const contribution = { amount: "250.50", contributedOn: "2026-01-15", idempotencyKey: randomUUID() };
  expect((await app.post(`/api/goals/${mine}/contributions`, { headers, data: contribution })).status()).toBe(201);
  expect((await (await app.get(`/api/goals/${mine}`, { headers })).json()).progress.saved).toBe("350.50");
  expect((await app.get(`/api/goals/${theirs}`, { headers })).status()).toBe(404);
  expect((await app.post(`/api/goals/${theirs}/contributions`, { headers, data: { ...contribution, idempotencyKey: randomUUID() } })).status()).toBe(404);
  for (const path of ["/api/budgets", "/api/goals", `/api/goals/${mine}`]) expect((await (await newClient()).get(path)).status()).toBe(401);
});

test("the phone dashboard compares this month with the same days of last month", async ({ request }) => {
  const email = await apiSession(request, "phone");
  const userId = await userIdOf(email);
  const food = await categoryId("Food and groceries", "expense");
  const get = async (query = "") => (await request.get(`/api/dashboard${query}`)).json();

  expect((await get()).change).toEqual({ income: null, expense: null });
  const { today } = await get();
  const [y, m] = today.split("-").map(Number);
  const lastMonthFirst = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
  for (const [amount, day] of [["200.00", lastMonthFirst], ["300.00", `${today.slice(0, 7)}-01`]]) {
    await sql`insert into transactions (user_id, category_id, kind, amount, currency, description, transaction_date) values (${userId}, ${food}, 'expense', ${amount}, 'NGN', 'x', ${day})`;
  }
  const now = await get();
  expect(now.change).toEqual({ income: null, expense: 50 });
  expect(now.expenseByCategory[0]).toMatchObject({ name: "Food and groceries", amount: "300.00" });
  expect((await get("?period=last_month")).totals.expense).toBe("200.00");
  expect((await request.get("/api/dashboard?period=nonsense")).status()).toBe(400);
});

test("the phone app manages its own budgets and goals, and nobody else's", async ({ request }) => {
  const signInToken = async (who: string) => {
    const res = await (await newClient()).post("/api/auth/sign-in/email", { data: { email: who, password: PASSWORD } });
    return { authorization: `Bearer ${res.headers()["set-auth-token"]}` };
  };
  const mine = await signInToken(await apiSession(request, "phone"));
  const theirs = await signInToken(await apiSession(await newClient(), "phone-other"));
  const app = await newClient();
  const food = await categoryId("Food and groceries", "expense");

  const budget = { month: "2026-01", overallLimit: "5000", lines: [{ categoryId: food, limit: "1000" }] };
  const { id } = await (await app.post("/api/budgets", { headers: mine, data: budget })).json();
  expect((await app.post("/api/budgets", { headers: mine, data: budget })).status()).toBe(409);
  expect((await app.patch(`/api/budgets/${id}`, { headers: mine, data: { overallLimit: "6000", lines: [] } })).status()).toBe(200);
  expect((await (await app.get(`/api/budgets/${id}`, { headers: mine })).json()).overall.limit).toBe("6000.00");
  for (const res of [app.get(`/api/budgets/${id}`, { headers: theirs }), app.patch(`/api/budgets/${id}`, { headers: theirs, data: { overallLimit: "1" } }), app.delete(`/api/budgets/${id}`, { headers: theirs })]) {
    expect((await res).status()).toBe(404);
  }
  expect((await app.delete(`/api/budgets/${id}`, { headers: mine })).status()).toBe(200);
  expect(await (await app.get("/api/budgets", { headers: mine })).json()).toEqual([]);

  const goal = (await (await app.post("/api/goals", { headers: mine, data: { name: "Rent", target: "900" } })).json()).id as string;
  expect((await app.patch(`/api/goals/${goal}`, { headers: mine, data: { name: "New rent" } })).status()).toBe(200);
  const added = await (await app.post(`/api/goals/${goal}/contributions`, { headers: mine, data: { amount: "100", contributedOn: "2026-01-15" } })).json();
  expect((await app.delete(`/api/contributions/${added.id}`, { headers: theirs })).status()).toBe(404);
  expect((await app.delete(`/api/contributions/${added.id}`, { headers: mine })).status()).toBe(200);
  for (const action of ["complete", "reopen", "archive", "restore"]) {
    expect((await app.post(`/api/goals/${goal}/status`, { headers: mine, data: { action } })).status(), action).toBe(200);
  }
  expect((await app.post(`/api/goals/${goal}/status`, { headers: mine, data: { action: "explode" } })).status()).toBe(400);
  expect((await app.post(`/api/goals/${goal}/status`, { headers: theirs, data: { action: "archive" } })).status()).toBe(404);
  expect((await app.delete(`/api/goals/${goal}`, { headers: theirs })).status()).toBe(404);
  expect((await app.delete(`/api/goals/${goal}`, { headers: mine })).status()).toBe(200);
  expect((await (await newClient()).post("/api/goals", { data: {}, headers: { origin: BASE_URL } })).status()).toBe(401);
});

test("the phone app manages its own accounts, categories and recurring items, and nobody else's", async ({ request }) => {
  const signInToken = async (who: string) => {
    const res = await (await newClient()).post("/api/auth/sign-in/email", { data: { email: who, password: PASSWORD } });
    return { authorization: `Bearer ${res.headers()["set-auth-token"]}` };
  };
  const mine = await signInToken(await apiSession(request, "phone"));
  const theirs = await signInToken(await apiSession(await newClient(), "phone-other"));
  const app = await newClient();
  const food = await categoryId("Food and groceries", "expense");
  const post = (path: string, data: object, headers = mine) => app.post(path, { headers, data });

  const account = (await (await post("/api/accounts", { name: "Cash", openingBalance: "50" })).json()).id as string;
  expect((await app.patch(`/api/accounts/${account}`, { headers: mine, data: { name: "Wallet" } })).status()).toBe(200);
  expect((await app.patch(`/api/accounts/${account}`, { headers: theirs, data: { name: "Stolen" } })).status()).toBe(404);
  expect((await post(`/api/accounts/${account}/archive`, { archived: true }, theirs)).status()).toBe(404);
  expect((await post(`/api/accounts/${account}/archive`, { archived: true })).status()).toBe(200);
  expect(await (await app.get("/api/accounts", { headers: mine })).json()).toEqual([]);
  expect((await (await app.get("/api/accounts?all=1", { headers: mine })).json())[0]).toMatchObject({ name: "Wallet", archived: true });

  const own = (await (await post("/api/categories", { type: "expense", name: "Pets" })).json()).id as string;
  expect((await app.patch(`/api/categories/${own}`, { headers: mine, data: { name: "Dog" } })).status()).toBe(200);
  expect((await app.patch(`/api/categories/${own}`, { headers: theirs, data: { name: "Cat" } })).status()).toBe(404);
  expect((await app.patch(`/api/categories/${food}`, { headers: mine, data: { name: "Mine" } })).status()).toBe(403);
  expect((await post(`/api/categories/${own}/archive`, { archived: true })).status()).toBe(200);
  expect((await (await app.get("/api/categories", { headers: mine })).json()).some((c: { id: string }) => c.id === own)).toBe(false);

  const today = (await (await app.get("/api/dashboard", { headers: mine })).json()).today as string;
  const rule = { kind: "expense", amount: "20", description: "Rent", categoryId: food, frequency: "monthly", intervalCount: 1, startDate: today };
  const ruleId = (await (await post("/api/recurring", rule)).json()).id as string;
  const { pending } = await (await app.get("/api/recurring", { headers: mine })).json();
  expect(pending).toHaveLength(1);
  expect((await (await app.get("/api/dashboard", { headers: mine })).json()).waiting).toBe(1);
  expect((await post(`/api/recurring/pending/${pending[0].id}`, { action: "post" }, theirs)).status()).toBe(404);
  expect((await post(`/api/recurring/pending/${pending[0].id}`, { action: "post", amount: "lots" })).status()).toBe(400);
  expect((await post(`/api/recurring/pending/${pending[0].id}`, { action: "post", amount: "22" })).status()).toBe(200);
  expect((await (await app.get("/api/transactions", { headers: mine })).json()).total).toBe(1);
  expect((await app.patch(`/api/recurring/${ruleId}`, { headers: mine, data: { amount: "25" } })).status()).toBe(200);
  for (const action of ["pause", "resume"]) expect((await post(`/api/recurring/${ruleId}/status`, { action })).status(), action).toBe(200);
  expect((await post(`/api/recurring/${ruleId}/status`, { action: "pause" }, theirs)).status()).toBe(404);
  expect((await app.delete(`/api/recurring/${ruleId}`, { headers: theirs })).status()).toBe(404);
  expect((await app.delete(`/api/recurring/${ruleId}`, { headers: mine })).status()).toBe(200);
});

test("the phone app imports and exports CSV and keeps preferences", async ({ request }) => {
  const signIn = async (who: string) => {
    const res = await (await newClient()).post("/api/auth/sign-in/email", { data: { email: who, password: PASSWORD } });
    return { authorization: `Bearer ${res.headers()["set-auth-token"]}` };
  };
  const mine = await signIn(await apiSession(request, "phone"));
  const theirs = await signIn(await apiSession(await newClient(), "phone-other"));
  const app = await newClient();

  expect((await app.patch("/api/preferences", { headers: mine, data: { timezone: "Europe/London" } })).status()).toBe(200);
  expect((await (await app.get("/api/preferences", { headers: mine })).json()).timezone).toBe("Europe/London");
  expect((await app.patch("/api/preferences", { headers: mine, data: { timezone: "Mars/Base" } })).status()).toBe(400);

  const csv = "Date,Type,Amount,Description,Category\n2026-01-05,expense,10.00,Bread,Food and groceries\n";
  const preview = await (await app.post("/api/import", { headers: mine, data: { fileName: "a.csv", text: csv } })).json();
  expect(preview).toMatchObject({ ok: true, newCount: 1 });
  expect((await app.post(`/api/import/${preview.batchId}`, { headers: theirs })).status()).toBe(404);
  expect(await (await app.post(`/api/import/${preview.batchId}`, { headers: mine })).json()).toMatchObject({ inserted: 1 });
  expect(await (await app.get("/api/transactions/export", { headers: mine })).text()).toContain("Bread");
  expect((await app.post("/api/import", { headers: mine, data: { fileName: "big.csv", text: "x".repeat(600 * 1024) } })).status()).toBe(400);
});

test("the phone app can sign up, reset, change the password, manage devices and delete the account", async () => {
  const app = await newClient();
  const email = `phone-life-${randomUUID().slice(0, 8)}@e2e.test`;
  const signUp = await app.post("/api/auth/sign-up/email", { data: { name: "Phone Person", email, password: PASSWORD, callbackURL: "/dashboard" } });
  expect(signUp.status(), await signUp.text()).toBe(200);
  expect((await app.post("/api/auth/request-password-reset", { data: { email, redirectTo: "/reset-password" } })).status()).toBe(200);
  await sql`update "user" set email_verified = true where email = ${email}`;

  const signIn = async (password: string) => (await (await newClient()).post("/api/auth/sign-in/email", { data: { email, password } })).headers()["set-auth-token"];
  const phone = await signIn(PASSWORD);
  await signIn(PASSWORD);
  const auth = (token: string) => ({ authorization: `Bearer ${token}` });
  const list = async (token: string) => (await (await (await newClient()).get("/api/auth/list-sessions", { headers: auth(token) })).json()) as { token: string }[];
  const current = (await (await (await newClient()).get("/api/auth/get-session", { headers: auth(phone) })).json()).session.token as string;
  const others = (await list(phone)).filter((s) => s.token !== current);
  const before = others.length;
  const revoke = await (await newClient()).post("/api/auth/revoke-session", { headers: auth(phone), data: { token: others[0].token } });
  expect(revoke.status(), await revoke.text()).toBe(200);
  expect((await list(phone)).length).toBe(before);

  const newPassword = `${PASSWORD}-new`;
  const changed = await (await newClient()).post("/api/auth/change-password", { headers: auth(phone), data: { currentPassword: PASSWORD, newPassword, revokeOtherSessions: true } });
  expect(changed.status(), await changed.text()).toBe(200);
  const fresh = changed.headers()["set-auth-token"];
  expect(fresh).toBeTruthy();
  expect((await (await newClient()).get("/api/dashboard", { headers: auth(phone) })).status()).toBe(401);
  expect((await (await newClient()).get("/api/dashboard", { headers: auth(fresh) })).status()).toBe(200);

  const wrong = await (await newClient()).post("/api/auth/delete-user", { headers: auth(fresh), data: { password: "not-the-password" } });
  expect(wrong.ok()).toBe(false);
  const gone = await (await newClient()).post("/api/auth/delete-user", { headers: auth(fresh), data: { password: newPassword } });
  expect(gone.status(), await gone.text()).toBe(200);
  expect(await signIn(newPassword)).toBeUndefined();
});

/** The code an authenticator app would show for the secret in an otpauth:// address. */
function codeFor(totpURI: string) {
  const bits = [...new URL(totpURI).searchParams.get("secret")!].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const secret = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2))).toString();
  return createOTP(secret).totp();
}

test("two-factor sign-in from the phone app: no session without the code, backup codes work once", async ({ request }) => {
  const email = await apiSession(request, "phone-2fa");
  const call = async (path: string, data: object, headers: Record<string, string> = {}) => (await newClient()).post(`/api/auth/${path}`, { data, headers });
  const signIn = () => call("sign-in/email", { email, password: PASSWORD });
  const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
  const dashboard = async (token: string) => (await (await newClient()).get("/api/dashboard", { headers: bearer(token) })).status();

  const first = (await signIn()).headers()["set-auth-token"];
  const enabled = await call("two-factor/enable", { password: PASSWORD }, bearer(first));
  expect(enabled.status(), await enabled.text()).toBe(200);
  const { totpURI, backupCodes } = await enabled.json();

  // Not switched on until a code proves the authenticator works.
  expect((await signIn()).headers()["set-auth-token"]).toBeTruthy();
  const confirmed = await call("two-factor/verify-totp", { code: await codeFor(totpURI) }, bearer(first));
  expect(confirmed.status(), await confirmed.text()).toBe(200);

  const half = await signIn();
  expect(await half.json()).toMatchObject({ twoFactorRedirect: true });
  expect(half.headers()["set-auth-token"]).toBeFalsy();
  const challenge = { "x-two-factor-challenge": half.headers()["x-two-factor-challenge"] };
  expect(challenge["x-two-factor-challenge"]).toBeTruthy();

  expect((await call("two-factor/verify-totp", { code: "000000" }, challenge)).status()).toBe(401);
  // A browser cannot use the header to get round its own checks.
  expect((await call("two-factor/verify-totp", { code: await codeFor(totpURI) }, { ...challenge, "sec-fetch-mode": "cors" })).ok()).toBe(false);
  const done = await call("two-factor/verify-totp", { code: await codeFor(totpURI) }, challenge);
  expect(done.status(), await done.text()).toBe(200);
  const token = done.headers()["set-auth-token"];
  expect(await dashboard(token)).toBe(200);

  const withBackup = async () => {
    const res = await signIn();
    return call("two-factor/verify-backup-code", { code: backupCodes[0] }, { "x-two-factor-challenge": res.headers()["x-two-factor-challenge"] });
  };
  expect((await withBackup()).status()).toBe(200);
  expect((await withBackup()).ok()).toBe(false);

  expect((await call("two-factor/disable", { password: "not-the-password" }, bearer(token))).ok()).toBe(false);
  const off = await call("two-factor/disable", { password: PASSWORD }, bearer(token));
  expect(off.status(), await off.text()).toBe(200);
  expect((await signIn()).headers()["set-auth-token"]).toBeTruthy();
});
