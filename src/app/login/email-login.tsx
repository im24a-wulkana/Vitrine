"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "@neon/auth/next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CODE_LENGTH, MIN_PASSWORD, RESET_PATH, emailLoginError } from "@/lib/email-login";

const authClient = createAuthClient();

type View = "sign-in" | "sign-up" | "confirm" | "unconfirmed" | "forgot" | "forgot-sent" | "reset";

const TITLES: Record<View, string> = {
  "sign-in": "Sign in",
  "sign-up": "Create account",
  confirm: "Check your email",
  unconfirmed: "Confirm your email",
  forgot: "Forgot password",
  "forgot-sent": "Check your email",
  reset: "New password",
};

const text = "inline-flex min-h-11 items-center text-sm underline underline-offset-4";

export function EmailLogin({ resetExpired = false, resetToken }: { resetExpired?: boolean; resetToken?: string }) {
  const [open, setOpen] = useState(resetExpired || Boolean(resetToken));
  const [view, setView] = useState<View>(resetToken ? "reset" : resetExpired ? "forgot" : "sign-in");
  const [message, setMessage] = useState(resetExpired ? "That link has expired or was already used. Ask for a new one here." : "");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);

  function show(next: View, note = "") {
    setView(next);
    setMessage(note);
    setError("");
    // The form that had focus is gone, so say where you are now.
    requestAnimationFrame(() => heading.current?.focus());
  }

  /** True when it worked. Otherwise the reason is on screen. */
  async function attempt(call: () => Promise<{ error: unknown }>) {
    setBusy(true);
    setError("");
    setMessage("");
    const { error: failure } = await call().catch((thrown: unknown) => ({ error: thrown ?? true }));
    setBusy(false);
    if (!failure) return true;
    const reason = emailLoginError(failure);
    if (reason === "unconfirmed") show("unconfirmed");
    else setError(reason);
    return false;
  }

  /** Both steps ask for the code from the email. */
  const waiting = view === "confirm" || view === "unconfirmed";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");

    if (view === "sign-in") {
      if (await attempt(() => authClient.signIn.email({ email, password }))) router.replace("/closet");
    } else if (view === "sign-up") {
      if (await attempt(() => authClient.signUp.email({ email, password, name: email.split("@")[0] }))) show("confirm");
    } else if (waiting) {
      const otp = String(form.get("code") ?? "").replace(/\D/g, "");
      if (await attempt(() => authClient.emailOtp.verifyEmail({ email, otp }))) router.replace("/closet");
    } else if (view === "forgot") {
      if (await attempt(() => authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}${RESET_PATH}` }))) show("forgot-sent");
    } else if (view === "reset" && resetToken) {
      if (await attempt(() => authClient.resetPassword({ newPassword: password, token: resetToken }))) {
        // The link only works once, so take it out of the address.
        window.history.replaceState(null, "", "/login");
        show("sign-in", "Your password is changed. Sign in with the new one.");
      }
    }
  }

  async function resend() {
    if (await attempt(() => authClient.sendVerificationEmail({ email }))) setMessage("We sent a new code. The old one no longer works.");
  }

  const hasForm = view !== "forgot-sent";
  const newPassword = view === "sign-up" || view === "reset";
  const action = { "sign-in": "Sign in", "sign-up": "Create account", forgot: "Send link", reset: "Save password", confirm: "Confirm", unconfirmed: "Confirm", "forgot-sent": "" }[view];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError("");
      }}
    >
      <Button type="button" variant="outline" size="lg" onClick={() => setOpen(true)}>
        Continue with email
      </Button>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto [&>button]:top-1 [&>button]:right-1 [&>button]:size-11">
        <DialogHeader>
          <DialogTitle ref={heading} tabIndex={-1} className="pr-8 outline-none">
            {TITLES[view]}
          </DialogTitle>
          <DialogDescription>
            {view === "sign-in" && "Use the email and password you signed up with."}
            {view === "sign-up" && "We'll email you a code to confirm it's you."}
            {view === "confirm" && `If ${email} doesn't have an account yet, a ${CODE_LENGTH}-digit code is on its way. It works for 5 minutes.`}
            {view === "unconfirmed" && `Before you can sign in, enter the ${CODE_LENGTH}-digit code we just emailed to ${email}. It works for 5 minutes.`}
            {view === "forgot" && "We'll email you a link to choose a new one."}
            {view === "forgot-sent" && `If ${email} has an account, a link is on its way. It works for one hour.`}
            {view === "reset" && "Choose a new password for your account."}
          </DialogDescription>
        </DialogHeader>

        <p role="status" className={message ? "font-medium" : "sr-only"}>
          {message}
        </p>

        {hasForm && (
          <form key={view} onSubmit={submit} className="flex flex-col gap-4">
            {waiting && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="login-code">Code</Label>
                <Input id="login-code" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern={`\\s*(\\d\\s*){${CODE_LENGTH}}`} title={`The ${CODE_LENGTH} digits from the email`} className="text-lg tracking-[0.3em]" />
              </div>
            )}
            {!waiting && view !== "reset" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="login-email">Email</Label>
                <Input id="login-email" name="email" type="email" required autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value.trim())} />
              </div>
            )}
            {!waiting && view !== "forgot" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="login-password">{view === "reset" ? "New password" : "Password"}</Label>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  minLength={newPassword ? MIN_PASSWORD : undefined}
                  maxLength={128}
                  autoComplete={newPassword ? "new-password" : "current-password"}
                  aria-describedby={newPassword ? "login-password-hint" : undefined}
                />
                {newPassword && (
                  <p id="login-password-hint" className="text-muted-foreground">
                    At least {MIN_PASSWORD} characters.
                  </p>
                )}
              </div>
            )}
            {error && (
              <p role="alert" className="font-medium">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={busy}>
              {busy ? "One moment…" : action}
            </Button>
          </form>
        )}

        {!hasForm && error && (
          <p role="alert" className="font-medium">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-x-5">
          {view === "sign-in" && (
            <>
              <button type="button" className={text} onClick={() => show("sign-up")}>
                Create an account
              </button>
              <button type="button" className={text} onClick={() => show("forgot")}>
                Forgot password?
              </button>
            </>
          )}
          {waiting && email && (
            <button type="button" className={text} disabled={busy} onClick={resend}>
              Send a new code
            </button>
          )}
          {view !== "sign-in" && (
            <button type="button" className={text} onClick={() => show("sign-in")}>
              {view === "sign-up" || view === "confirm" ? "I already have an account" : "Back to sign in"}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
