import { Page, expect } from "@playwright/test";
import { createClient, type EmailOtpType } from "@supabase/supabase-js";
import { TEST_CONFIG } from "../config/test-env";
import { fetchOtpCode } from "./otp";
import { assertSafeE2eTarget, isLocalE2eTarget } from "./e2eData";
import { adminClient } from "./supabaseAdmin";

/** Must match `storageKey` in src/integrations/supabase/client.ts. */
const APP_AUTH_STORAGE_KEY = "sb-auth-token";

// Signs in via the OTP flow, pre-onboarding the voter so onboarding never shows here.
export async function signIn(page: Page, email = generateTestEmail()) {
  await submitOtpSignIn(page, email, { preOnboard: true });

  await expect(page.getByRole("button", { name: /user menu/i })).toBeVisible({
    timeout: 15000,
  });

  return email;
}

// Signs in a fresh, pre-onboarded admin user via OTP — a distinct email per
// call (rather than the shared seeded admin) so concurrent sign-ins across
// parallel workers/browser projects never race over the same Mailpit inbox.
export async function signInAsAdmin(page: Page, email = generateTestEmail()) {
  await submitOtpSignIn(page, email, { preOnboard: true, asAdmin: true });

  await expect(page.getByRole("button", { name: /user menu/i })).toBeVisible({
    timeout: 15000,
  });

  return email;
}

// Runs the OTP flow up through code verification; pass preOnboard to skip onboarding.
export async function submitOtpSignIn(
  page: Page,
  email: string,
  {
    preOnboard = false,
    asAdmin = false,
  }: { preOnboard?: boolean; asAdmin?: boolean } = {},
) {
  if (preOnboard) {
    const userId = await createPreOnboardedUser(email);
    if (asAdmin) {
      await grantAdminRole(userId);
    }
  }

  if (!isLocalE2eTarget()) {
    await signInViaMagicLink(page, email);
    return;
  }

  await page.goto("/");

  await page.getByRole("button", { name: /sign in/i }).click();

  const authDialog = page.getByRole("dialog");
  await expect(authDialog).toBeVisible();

  await page.getByLabel(/^email$/i).fill(email);
  // 2s buffer guards against clock skew with the Mailpit container.
  const requestedAt = Date.now() - 2000;
  await page.getByRole("button", { name: /send magic link/i }).click();

  const otp = await fetchOtpCode(email, requestedAt);

  await page.locator("input[data-input-otp]").fill(otp);
  await page.getByRole("button", { name: /verify code/i }).click();
}

/**
 * Remote projects have no Mailpit inbox to read an OTP from. Following an
 * admin-generated link lands on an implicit-flow redirect, which the app's
 * PKCE client rejects, so verify the token here and seed the resulting session
 * where the app's auth client reads it.
 */
async function signInViaMagicLink(page: Page, email: string) {
  assertSafeE2eTarget();

  const { data, error } = await adminClient.auth.admin.generateLink({
    type: "magiclink",
    email,
  });

  if (error || !data.properties.hashed_token) {
    throw new Error(
      `Failed to generate a magic link for ${email}: ${error?.message ?? "no token returned"}`,
    );
  }

  // A fresh email gets a signup link even when a magic link was requested.
  const verifier = createClient(
    TEST_CONFIG.SUPABASE_URL,
    TEST_CONFIG.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: verified, error: verifyError } = await verifier.auth.verifyOtp({
    token_hash: data.properties.hashed_token,
    type: data.properties.verification_type as EmailOtpType,
  });

  if (verifyError || !verified.session) {
    throw new Error(
      `Failed to verify the magic link for ${email}: ${verifyError?.message ?? "no session returned"}`,
    );
  }

  await page.addInitScript(
    ([key, session]) => localStorage.setItem(key, session),
    [APP_AUTH_STORAGE_KEY, JSON.stringify(verified.session)] as const,
  );
  await page.goto("/");
}

export async function signOut(page: Page) {
  const userMenu = page.getByRole("button", { name: /user menu/i });

  if (await userMenu.isVisible()) {
    await userMenu.click();

    await page.getByRole("menuitem", { name: /sign out/i }).click();

    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  }
}

export async function isAuthenticated(page: Page): Promise<boolean> {
  return await page.getByRole("button", { name: /user menu/i }).isVisible();
}

// Unique per call so concurrent/sequential signIns never race over the same OTP inbox.
export function generateTestEmail(
  suffix:
    | string
    | number = `${process.pid}-${Math.random().toString(36).slice(2, 8)}`,
) {
  return `${TEST_CONFIG.TEST_USER_EMAIL_BASE}-${suffix}@${TEST_CONFIG.TEST_USER_EMAIL_DOMAIN}`;
}

// The username a pre-onboarded test user gets, derived the same way createPreOnboardedUser derives it.
export function usernameFromEmail(email: string): string {
  return email.split("@")[0];
}

// Pre-creates an already-onboarded voter via the admin API so OTP sign-in never shows onboarding.
async function createPreOnboardedUser(email: string): Promise<string> {
  const username = usernameFromEmail(email);

  const { data, error: createError } = await adminClient.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { username },
  });

  if (createError) {
    throw new Error(
      `Failed to pre-create onboarded test user ${email}: ${createError.message}`,
    );
  }

  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ completed_onboarding: true })
    .eq("id", data.user.id);

  if (updateError) {
    throw new Error(
      `Failed to mark test user ${email} onboarded: ${updateError.message}`,
    );
  }

  return data.user.id;
}

async function grantAdminRole(userId: string): Promise<void> {
  const { error } = await adminClient.from("admin_roles").insert({
    user_id: userId,
    role: "admin",
    created_by: userId,
  });

  if (error) {
    throw new Error(
      `Failed to grant admin role to test user ${userId}: ${error.message}`,
    );
  }
}
