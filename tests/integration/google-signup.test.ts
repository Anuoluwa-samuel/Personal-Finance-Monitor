import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

/** A first sign-in with Google creates the account directly, so the invite list is checked where accounts are made. */
describe("invite list and accounts created by a social sign-in", () => {
  it("refuses an address that is not on the list and accepts one that is", async () => {
    const invited = `invited-${randomUUID()}@example.test`;
    vi.stubEnv("ALLOWED_SIGNUP_EMAILS", invited);
    vi.resetModules();
    const { auth } = await import("@/lib/auth");
    const { internalAdapter } = await auth.$context;
    await expect(internalAdapter.createUser({ email: `stranger-${randomUUID()}@example.test`, name: "Stranger", emailVerified: true }, undefined as never)).rejects.toMatchObject({ body: { code: "SIGNUP_CLOSED" } });
    const made = await internalAdapter.createUser({ email: invited, name: "Invited", emailVerified: true }, undefined as never);
    expect(made.email).toBe(invited);
    await internalAdapter.deleteUser(made.id);
    vi.unstubAllEnvs();
  });
});
