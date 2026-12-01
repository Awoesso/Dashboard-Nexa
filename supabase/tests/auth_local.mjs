import { createHmac, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const output = execFileSync("npx", ["supabase", "status", "-o", "json"], {
  encoding: "utf8",
});
const local = JSON.parse(output.slice(output.indexOf("{")));
const { API_URL: apiUrl, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceRoleKey } = local;
const admin = createClient(apiUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anon = createClient(apiUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const suffix = randomUUID();
const tests = [];
const createdUserIds = new Set();

function record(name, passed, detail) {
  tests.push({ name, passed });
  console.log(`${passed ? "PASS" : "FAIL"} ${name}: ${detail}`);
}

async function waitForEmail(email, previousIds = new Set()) {
  const mailbox = email.split("@")[0];
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const response = await fetch("http://127.0.0.1:54324/api/v1/messages");
    if (!response.ok) throw new Error("Local Inbucket message list is unavailable.");
    const payload = await response.json();
    const messages = Array.isArray(payload.messages) ? payload.messages : [];
    const message = messages.find((candidate) => {
      const recipients = JSON.stringify(
        candidate.To ?? candidate.to ?? candidate.envelope?.to ?? "",
      );
      return recipients.includes(email) || candidate.Username === mailbox || candidate.mailbox === mailbox;
    });
    const messageId = message?.ID ?? message?.id;
    if (message && !previousIds.has(messageId)) {
      const detailResponse = await fetch(
        `http://127.0.0.1:54324/api/v1/message/${encodeURIComponent(messageId)}`,
      );
      if (!detailResponse.ok) throw new Error("Local Inbucket message could not be read.");
      return detailResponse.json();
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Timed out waiting for a test email in local Inbucket.");
}

function extractVerificationUrl(message, expectedType) {
  const text = [
    message.text,
    message.Text,
    message.html,
    message.HTML,
    message.body,
    message.message,
    message,
  ]
    .map((part) => (typeof part === "string" ? part : JSON.stringify(part)))
    .join("\n");
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>]+/g)) {
    try {
      const candidate = new URL(match[0].replaceAll("&amp;", "").replace(/[),.]$/, ""));
      if (
        candidate.origin === apiUrl &&
        candidate.pathname === "/auth/v1/verify" &&
        candidate.searchParams.get("type") === expectedType &&
        candidate.searchParams.has("token")
      ) {
        return candidate;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function extractEmailOtp(message) {
  const text = [
    message.text,
    message.Text,
    message.html,
    message.HTML,
    message.body,
    message.message,
    message,
  ]
    .map((part) => (typeof part === "string" ? part : JSON.stringify(part)))
    .join("\n");
  return [...text.matchAll(/(?:^|\D)(\d{6})(?!\d)/g)].at(-1)?.[1] ?? null;
}

async function consumeLocalEmailLink(message, expectedType) {
  const verificationUrl = extractVerificationUrl(message, expectedType);
  if (!verificationUrl || verificationUrl.origin !== apiUrl) {
    throw new Error("Local Auth email does not contain the expected local verification URL.");
  }
  const response = await fetch(verificationUrl, { redirect: "manual" });
  if (response.status < 300 || response.status >= 400) {
    throw new Error(`Local email verification returned HTTP ${response.status}.`);
  }
  return response.headers.get("location");
}

function decodeBase32(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of value.toUpperCase().replace(/=+$/, "")) {
    const digit = alphabet.indexOf(char);
    if (digit < 0) throw new Error("Local TOTP secret is not valid base32.");
    bits += digit.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let offset = 0; offset + 8 <= bits.length; offset += 8) {
    bytes.push(Number.parseInt(bits.slice(offset, offset + 8), 2));
  }
  return Buffer.from(bytes);
}

function totp(secret) {
  const counter = Math.floor(Date.now() / 30_000);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 15;
  const binary =
    ((digest[offset] & 127) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];
  return String(binary % 1_000_000).padStart(6, "0");
}

async function createConfirmedUser(label) {
  const email = `auth-${label}-${suffix}@example.test`;
  const password = `Good-pass-${suffix}-A1!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: label, last_name: "Local test" },
  });
  if (error || !data.user) throw new Error("Unable to create local confirmed test account.");
  createdUserIds.add(data.user.id);
  const { data: signedIn, error: signInError } = await anon.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError || !signedIn.session) throw new Error("Unable to authenticate local test account.");
  const client = createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${signedIn.session.access_token}` } },
  });
  const sessionResult = await client.auth.setSession({
    access_token: signedIn.session.access_token,
    refresh_token: signedIn.session.refresh_token,
  });
  if (sessionResult.error) throw new Error("Unable to initialize the local test session.");
  return {
    email,
    password,
    userId: data.user.id,
    client,
    session: signedIn.session,
  };
}

async function main() {
  const email = `auth-signup-${suffix}@example.test`;
  const password = "Abcdef12";
  const rejectedPassword = await anon.auth.signUp({
    email: `auth-short-${suffix}@example.test`,
    password: "abcdef",
  });
  record("abcdef rejected by Auth", Boolean(rejectedPassword.error), rejectedPassword.error ? "rejected" : "accepted");

  const signup = await anon.auth.signUp({
    email,
    password,
    options: { data: { first_name: "Signup", last_name: "Local" } },
  });
  if (signup.data.user?.id) createdUserIds.add(signup.data.user.id);
  record(
    "Abcdef12 accepted without a session before email confirmation",
    !signup.error && Boolean(signup.data.user) && !signup.data.session,
    signup.error ? "rejected" : signup.data.session ? "session unexpectedly issued" : "confirmation required",
  );
  if (signup.error || !signup.data.user) throw new Error("Signup test could not continue.");

  const profile = await admin.from("profiles").select("id,store_name").eq("id", signup.data.user.id);
  const stores = await admin.from("stores").select("id,owner_id,status").eq("owner_id", signup.data.user.id);
  const settings = stores.data?.[0]
    ? await admin.from("store_settings").select("store_id").eq("store_id", stores.data[0].id)
    : { data: [], error: null };
  record(
    "unconfirmed signup creates one profile, store and settings",
    profile.data?.length === 1 &&
      Boolean(profile.data[0].store_name?.trim()) &&
      stores.data?.length === 1 &&
      stores.data[0].status === "active" &&
      stores.data[0].owner_id === signup.data.user.id &&
      settings.data?.length === 1,
    "local Auth onboarding rows verified",
  );

  const beforeConfirmation = await anon.auth.signInWithPassword({ email, password });
  record("login refused before confirmation", Boolean(beforeConfirmation.error), beforeConfirmation.error ? "refused" : "accepted");

  const inboxSignup = await waitForEmail(email);
  const signupToken = extractEmailOtp(inboxSignup);
  const signupVerification = signupToken
    ? await anon.auth.verifyOtp({ email, token: signupToken, type: "signup" })
    : { error: new Error("Confirmation email did not contain a six-digit code.") };
  record(
    "Inbucket signup confirmation code",
    !signupVerification.error && Boolean(signupVerification.data?.session),
    signupVerification.error ? "local confirmation code rejected or missing" : "local confirmation code verified",
  );
  if (signupVerification.error) throw new Error("Signup email code verification failed.");
  const afterConfirmation = await anon.auth.signInWithPassword({ email, password });
  record("login accepted after email confirmation", !afterConfirmation.error && Boolean(afterConfirmation.data.session), afterConfirmation.error ? "refused" : "accepted");
  if (afterConfirmation.error || !afterConfirmation.data.session) throw new Error("Confirmed login test could not continue.");

  const duplicate = await anon.auth.signUp({ email, password });
  const existingUserCount = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const matches = existingUserCount.data?.users.filter((user) => user.email === email) ?? [];
  record(
    "duplicate signup does not create another account",
    matches.length === 1,
    duplicate.error
      ? "Auth returned an error for the existing email"
      : duplicate.data.user
        ? "Auth returned a user-shaped response; admin count remains one"
        : "Auth returned a generic confirmation response; admin count remains one",
  );

  const beforeReset = await fetch("http://127.0.0.1:54324/api/v1/messages");
  const beforeResetPayload = await beforeReset.json();
  const beforeResetIds = new Set(
    (beforeResetPayload.messages ?? []).map((message) => message.ID ?? message.id),
  );
  const resetRequest = await anon.auth.resetPasswordForEmail(email, {
    redirectTo: "http://localhost:5173/reset-password",
  });
  record("password reset email requested locally", !resetRequest.error, resetRequest.error ? "Auth rejected request" : "request accepted");
  if (resetRequest.error) throw new Error("Password reset test could not continue.");
  const resetEmail = await waitForEmail(email, beforeResetIds);
  const recoveryRedirect = await consumeLocalEmailLink(resetEmail, "recovery");
  const recoveryUrl = recoveryRedirect ? new URL(recoveryRedirect) : null;
  const recoveryParams = recoveryUrl
    ? new URLSearchParams(recoveryUrl.hash.replace(/^#/, ""))
    : new URLSearchParams();
  const recoverySession = await anon.auth.setSession({
    access_token: recoveryParams.get("access_token") ?? "",
    refresh_token: recoveryParams.get("refresh_token") ?? "",
  });
  record(
    "recovery link from Inbucket creates a session",
    !recoverySession.error && Boolean(recoverySession.data.session),
    recoverySession.error ? "recovery session rejected" : "local recovery session issued",
  );
  if (recoverySession.error) throw new Error("Recovery verification failed.");
  const newPassword = "ResetPass12";
  const passwordUpdate = await anon.auth.updateUser({ password: newPassword });
  record("password reset completes", !passwordUpdate.error, passwordUpdate.error ? "password update rejected" : "updated");
  const oldLogin = await anon.auth.signInWithPassword({ email, password });
  const newLogin = await anon.auth.signInWithPassword({ email, password: newPassword });
  record("new password replaces old password", Boolean(oldLogin.error) && !newLogin.error && Boolean(newLogin.data.session), "old login rejected; new login accepted");
  if (newLogin.error || !newLogin.data.session) throw new Error("Post-reset login test could not continue.");

  const mfaClient = createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await mfaClient.auth.setSession({
    access_token: newLogin.data.session.access_token,
    refresh_token: newLogin.data.session.refresh_token,
  });
  const preFactor = await mfaClient.auth.mfa.getAuthenticatorAssuranceLevel();
  const ownProfileBefore = await mfaClient.from("profiles").select("id").eq("id", signup.data.user.id);
  record(
    "no-factor AAL1 can read own profile",
    !preFactor.error && preFactor.data.currentLevel === "aal1" && ownProfileBefore.data?.length === 1,
    preFactor.error ? "assurance lookup failed" : `AAL=${preFactor.data.currentLevel}`,
  );

  const enrollment = await mfaClient.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Local 4D verification",
  });
  record("real local TOTP enrollment", !enrollment.error && Boolean(enrollment.data.totp?.secret), enrollment.error ? "enrollment rejected" : "factor enrolled");
  if (enrollment.error || !enrollment.data.totp?.secret) {
    throw new Error("TOTP enrollment is unavailable in this local Auth configuration.");
  }
  const challenge = await mfaClient.auth.mfa.challenge({ factorId: enrollment.data.id });
  if (challenge.error) throw new Error("Local TOTP challenge failed.");
  const verification = await mfaClient.auth.mfa.verify({
    factorId: enrollment.data.id,
    challengeId: challenge.data.id,
    code: totp(enrollment.data.totp.secret),
  });
  record("real TOTP verification", !verification.error, verification.error ? "TOTP rejected" : "factor verified");
  if (verification.error) throw new Error("Local TOTP verification failed.");
  const assuranceAal2 = await mfaClient.auth.mfa.getAuthenticatorAssuranceLevel();
  const profileAal2 = await mfaClient.from("profiles").select("id").eq("id", signup.data.user.id);
  record(
    "verified session is AAL2 and can access protected table",
    assuranceAal2.data?.currentLevel === "aal2" && profileAal2.data?.length === 1,
    `AAL=${assuranceAal2.data?.currentLevel}; profile rows=${profileAal2.data?.length}`,
  );

  await mfaClient.auth.signOut({ scope: "local" });
  const aal1Login = await mfaClient.auth.signInWithPassword({ email, password: newPassword });
  if (aal1Login.error || !aal1Login.data.session) throw new Error("Could not start fresh AAL1 MFA test session.");
  const freshClient = createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const freshSession = await freshClient.auth.setSession({
    access_token: aal1Login.data.session.access_token,
    refresh_token: aal1Login.data.session.refresh_token,
  });
  if (freshSession.error) throw new Error("Could not initialize the fresh AAL1 session.");
  const freshAal = await freshClient.auth.mfa.getAuthenticatorAssuranceLevel();
  const profileAal1 = await freshClient.from("profiles").select("id").eq("id", signup.data.user.id);
  record(
    "verified factor with a fresh AAL1 token is denied by RLS",
    freshAal.data?.currentLevel === "aal1" &&
      freshAal.data?.nextLevel === "aal2" &&
      profileAal1.data?.length === 0,
    `current=${freshAal.data?.currentLevel}; next=${freshAal.data?.nextLevel}; profile rows=${profileAal1.data?.length}`,
  );
  const secondChallenge = await freshClient.auth.mfa.challenge({ factorId: enrollment.data.id });
  const secondVerification = secondChallenge.error
    ? secondChallenge
    : await freshClient.auth.mfa.verify({
        factorId: enrollment.data.id,
        challengeId: secondChallenge.data.id,
        code: totp(enrollment.data.totp.secret),
      });
  const refreshedAal = await freshClient.auth.mfa.getAuthenticatorAssuranceLevel();
  const profileAfterSecondFactor = await freshClient.from("profiles").select("id").eq("id", signup.data.user.id);
  record(
    "real second challenge raises fresh session to AAL2",
    !secondVerification.error &&
      refreshedAal.data?.currentLevel === "aal2" &&
      profileAfterSecondFactor.data?.length === 1,
    secondVerification.error ? "verification failed" : `AAL=${refreshedAal.data?.currentLevel}`,
  );

  const rotationUser = await createConfirmedUser("rotation");
  const firstRefreshToken = rotationUser.session.refresh_token;
  const refreshResponse = await fetch(`${apiUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: firstRefreshToken }),
  });
  const rotated = await refreshResponse.json();
  record(
    "refresh token rotation",
    refreshResponse.ok &&
      Boolean(rotated.refresh_token) &&
      rotated.refresh_token !== firstRefreshToken,
    refreshResponse.ok ? "new refresh token issued" : "refresh request rejected",
  );

  const failures = tests.filter((test) => !test.passed);
  console.log(`\n${tests.length - failures.length}/${tests.length} Auth checks passed.`);
  if (failures.length) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Local Auth test failed.");
  process.exitCode = 1;
} finally {
  for (const userId of createdUserIds) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) console.error("One local synthetic Auth account could not be deleted; run the documented local reset.");
  }
}
