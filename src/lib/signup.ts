/** Who may create an account. `list` is ALLOWED_SIGNUP_EMAILS (comma-separated); unset or blank means anyone. */
export function signupAllowed(email: string, list: string | undefined): boolean {
  const allowed = (list ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return allowed.length === 0 || allowed.includes(email.trim().toLowerCase());
}
