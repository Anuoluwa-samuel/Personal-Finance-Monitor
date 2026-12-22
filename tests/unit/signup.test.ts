import { describe, expect, it } from "vitest";
import { signupAllowed } from "@/lib/signup";

describe("signupAllowed", () => {
  it("lets anyone register when no list is set", () => {
    expect(signupAllowed("a@x.com", undefined)).toBe(true);
    expect(signupAllowed("a@x.com", "  ")).toBe(true);
  });
  it("only lets listed addresses register, ignoring case and spaces", () => {
    const list = "me@x.com, Friend@y.com";
    expect(signupAllowed(" ME@x.com ", list)).toBe(true);
    expect(signupAllowed("friend@y.com", list)).toBe(true);
    expect(signupAllowed("stranger@x.com", list)).toBe(false);
    expect(signupAllowed("me@x.com.evil.com", list)).toBe(false);
  });
});
