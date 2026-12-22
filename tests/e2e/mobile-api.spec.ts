import { randomUUID } from "node:crypto";
import { request as playwrightRequest } from "@playwright/test";
import { BASE_URL, PASSWORD } from "./env";
import { apiSession, categoryId, expect, randomIp, test } from "./helpers";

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
