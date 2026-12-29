import { expect, type Page } from "@playwright/test";
import { test } from "../fixtures/adminDashboard";

const ADMIN_TABS = ["Artists", "Festival Management"];
const SUPER_ADMIN_TABS = ["Analytics", "Admin Roles"];

test.describe("Admin dashboard: who gets in", () => {
  test("a signed-out visitor is sent home without seeing the admin tabs", async ({
    page,
  }) => {
    await watchForAdminTabs(page);

    await page.goto("/admin/artists");

    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
    expect(await adminTabsEverShown(page)).toBe(false);
  });

  test("a voter without a role is sent home without seeing the admin tabs", async ({
    voterPage: page,
  }) => {
    await watchForAdminTabs(page);

    await page.goto("/admin/artists");

    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(
      page.getByRole("button", { name: /user menu/i }),
    ).toBeVisible();
    expect(await adminTabsEverShown(page)).toBe(false);
  });

  // Fails on main: the admin layout shows the super admin tabs to every
  // admin. Re-enabled with the fix in https://github.com/chiptus/UpLine/pull/561.
  test.fixme(
    "an admin sees the admin tabs but not the super admin ones",
    async ({ adminPage: page }) => {
      await page.goto("/admin/artists");

      for (const name of ADMIN_TABS) {
        await expect(
          page.getByRole("tab", { name, exact: true }),
        ).toBeVisible();
      }
      for (const name of SUPER_ADMIN_TABS) {
        await expect(page.getByRole("tab", { name, exact: true })).toHaveCount(
          0,
        );
      }
    },
  );
});

/**
 * Flags any admin tab that renders, even for a single frame before a
 * redirect, so the "never shows" checks can't pass on timing alone.
 */
async function watchForAdminTabs(page: Page) {
  await page.addInitScript((names) => {
    new MutationObserver(() => {
      if (adminTabRendered()) {
        sessionStorage.setItem("e2e-admin-tabs-seen", "true");
      }
    }).observe(document, { childList: true, subtree: true });

    function adminTabRendered() {
      return Array.from(document.querySelectorAll('[role="tab"]')).some((tab) =>
        names.includes(tab.textContent?.trim() ?? ""),
      );
    }
  }, ADMIN_TABS);
}

async function adminTabsEverShown(page: Page) {
  return page.evaluate(
    () => sessionStorage.getItem("e2e-admin-tabs-seen") === "true",
  );
}
