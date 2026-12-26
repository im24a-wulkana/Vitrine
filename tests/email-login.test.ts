import assert from "node:assert/strict";
import { test } from "node:test";
import { emailLoginError, loginStart } from "../src/lib/email-login";

test("the login page opens on the right step", () => {
  assert.deepEqual(loginStart({}), {});
  assert.deepEqual(loginStart({ reset: "1", token: "abc" }), { resetToken: "abc" });
  assert.deepEqual(loginStart({ reset: "1", error: "INVALID_TOKEN" }), { resetExpired: true });
  assert.deepEqual(loginStart({ reset: "1" }), { resetExpired: true });
});

test("sign-in problems are explained in plain words", () => {
  assert.equal(emailLoginError({ code: "EMAIL_NOT_VERIFIED" }), "unconfirmed");
  assert.match(emailLoginError({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }), /already has an account/);
  assert.match(emailLoginError({ code: "INVALID_EMAIL_OR_PASSWORD" }), /don't match/);
  assert.match(emailLoginError({ code: "INVALID_OTP" }), /isn't right/);
  assert.match(emailLoginError({ code: "OTP_EXPIRED" }), /expired/);
  assert.match(emailLoginError({ code: "TOO_MANY_ATTEMPTS" }), /Send a new one/);
  // What the auth library really hands over: its own code outside, the original inside.
  assert.match(emailLoginError({ code: "validation_failed", status: 400, error: { code: "INVALID_OTP", status: 400 } }), /isn't right/);
  assert.match(emailLoginError({ code: "bad_jwt", status: 401, error: { code: "INVALID_TOKEN", status: 400 } }), /link has expired/);
  assert.match(emailLoginError({ status: 429 }), /Wait a minute/);
  assert.match(emailLoginError(new Error("offline")), /didn't work/);
  assert.match(emailLoginError(true), /didn't work/);
});
