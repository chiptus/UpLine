import { test as base, expect, type Page } from "@playwright/test";
import { generateTestEmail, submitOtpSignIn } from "../utils/login";
import { uniqueSuffix } from "../utils/uniqueName";
import { deleteUser, insertUser } from "../utils/userRows";

type Fixtures = {
  /** `page`, signed in as a fresh user with the `admin` role. */
  adminPage: Page;
  /** `page`, signed in as a fresh user with the `super_admin` role. */
  superAdminPage: Page;
  /** `page`, signed in as a fresh user with no admin role. */
  voterPage: Page;
};

export const test = base.extend<Fixtures>({
  adminPage: async ({ page }, provide) => {
    await signInAsNewUser(page, "admin", provide);
  },

  superAdminPage: async ({ page }, provide) => {
    await signInAsNewUser(page, "super_admin", provide);
  },

  voterPage: async ({ page }, provide) => {
    await signInAsNewUser(page, null, provide);
  },
});

async function signInAsNewUser(
  page: Page,
  role: "admin" | "super_admin" | null,
  provide: (page: Page) => Promise<void>,
) {
  const email = generateTestEmail(`${role ?? "voter"}-${uniqueSuffix()}`);
  const userId = await insertUser(email, role);
  try {
    await submitOtpSignIn(page, email);
    await expect(page.getByRole("button", { name: /user menu/i })).toBeVisible({
      timeout: 15000,
    });
    await provide(page);
  } finally {
    await deleteUser(userId);
  }
}
