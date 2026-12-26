export const MIN_PASSWORD = 8;
/** Neon Auth's codes have six digits and work for five minutes. */
export const CODE_LENGTH = 6;

/** Where the link in the password email ends up. A token is added to it. */
export const RESET_PATH = "/login?reset=1";

/** What the login page should open with, from its address. */
export function loginStart(params: Record<string, string | string[] | undefined>): { resetExpired?: boolean; resetToken?: string } {
  if (params.reset) {
    return typeof params.token === "string" && params.token && !params.error ? { resetToken: params.token } : { resetExpired: true };
  }
  return {};
}

/** A sentence for the person, or "unconfirmed" when they still have to enter the code. */
export function emailLoginError(failure: unknown): string {
  // The auth library swaps most codes for its own and keeps the original one level down.
  const outer = (typeof failure === "object" && failure ? failure : {}) as { code?: string; status?: number; error?: { code?: string; status?: number } };
  const known = (outer.error?.code ?? outer.code ?? "").toUpperCase();
  const status = outer.error?.status ?? outer.status;
  if (known === "EMAIL_NOT_VERIFIED" || known === "EMAIL_NOT_CONFIRMED") return "unconfirmed";
  if (known.startsWith("USER_ALREADY_EXISTS")) return "This email already has an account. Sign in, or continue with Google if that's how you joined.";
  if (known === "INVALID_EMAIL_OR_PASSWORD" || known === "INVALID_CREDENTIALS") return "That email and password don't match. If you joined with Google, continue with Google instead.";
  if (known === "INVALID_EMAIL") return "Enter a full email address, like name@example.com.";
  if (known === "PASSWORD_TOO_SHORT") return `Use at least ${MIN_PASSWORD} characters.`;
  if (known === "PASSWORD_COMPROMISED") return "That password has appeared in a data leak. Choose another one.";
  if (known === "INVALID_OTP") return "That code isn't right. Check the newest email.";
  if (known === "OTP_EXPIRED") return "That code has expired. Send a new one.";
  if (known === "TOO_MANY_ATTEMPTS") return "Too many wrong codes. Send a new one.";
  if (known === "INVALID_TOKEN" || known === "TOKEN_EXPIRED") return "That link has expired or was already used. Ask for a new one.";
  if (status === 429) return "Too many tries. Wait a minute, then try again.";
  return "That didn't work. Check your connection and try again.";
}
