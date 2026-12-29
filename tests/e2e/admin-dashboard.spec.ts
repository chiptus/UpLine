import { expect, type Locator, type Page } from "@playwright/test";
import { test, uniqueName } from "../fixtures/adminDashboard";

const ADMIN_TABS = ["Artists", "Festival Management"];
const SUPER_ADMIN_TABS = ["Analytics", "Admin Roles"];
const SUPER_ADMIN_PATHS = ["/admin/analytics", "/admin/admins"];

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

  test("an admin sees the admin tabs but not the super admin ones", async ({
    adminPage: page,
  }) => {
    await page.goto("/admin/artists");

    for (const name of ADMIN_TABS) {
      await expect(page.getByRole("tab", { name, exact: true })).toBeVisible();
    }
    for (const name of SUPER_ADMIN_TABS) {
      await expect(page.getByRole("tab", { name, exact: true })).toHaveCount(0);
    }
  });

  for (const path of SUPER_ADMIN_PATHS) {
    test(`an admin opening ${path} is sent to the artists page`, async ({
      adminPage: page,
    }) => {
      await page.goto(path);

      await expect(page).toHaveURL((url) => url.pathname === "/admin/artists");
      await expect(
        page.getByRole("tab", { name: "Artists", exact: true }),
      ).toHaveAttribute("aria-selected", "true");
    });
  }

  test("a super admin sees every tab and can open the super admin pages", async ({
    superAdminPage: page,
  }) => {
    await page.goto("/admin/artists");
    for (const name of [...ADMIN_TABS, ...SUPER_ADMIN_TABS]) {
      await expect(page.getByRole("tab", { name, exact: true })).toBeVisible();
    }

    for (const path of SUPER_ADMIN_PATHS) {
      await page.goto(path);
      await expect(page).toHaveURL((url) => url.pathname === path);
    }
  });
});

test.describe("Admin dashboard: artists", () => {
  test("creates an artist that is still listed after a reload", async ({
    adminPage: page,
    newArtistName,
  }) => {
    await test.step("the artist doesn't exist yet", async () => {
      await page.goto(artistsPath(newArtistName));
      await expect(
        page.getByText("No artists found matching your search."),
      ).toBeVisible();
    });

    await test.step("add it through the Add New Artist dialog", async () => {
      const dialog = await openAddArtistDialog(page);
      await dialog.getByLabel("Artist Name").fill(newArtistName);
      const created = waitForWrite(page, "artists");
      await dialog.getByRole("button", { name: "Add Artist" }).click();
      await created;
      // The dialog stays open after a successful add, and Escape would only
      // dismiss the success toast stacked above it.
      await expect(dialog.getByLabel("Artist Name")).toHaveValue("");
      await dialog.getByRole("button", { name: "Close" }).click();
      await expect(dialog).toBeHidden();
    });

    await test.step("it's listed in the table", async () => {
      await expect(artistRow(page, newArtistName)).toBeVisible();
    });

    await test.step("it's still listed after a reload", async () => {
      await page.reload();
      await expect(artistRow(page, newArtistName)).toBeVisible();
    });
  });

  test("requires a name and creates nothing without one", async ({
    adminPage: page,
  }) => {
    await page.goto("/admin/artists");
    const artistWrites = recordWrites(page, "artists");

    const dialog = await openAddArtistDialog(page);
    await dialog.getByRole("button", { name: "Add Artist" }).click();

    await expect(dialog.getByText("Artist name is required")).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(artistWrites).toEqual([]);
  });

  test("renames an artist in the table and keeps the new name after a reload", async ({
    adminPage: page,
    artist,
  }) => {
    const newName = uniqueName("E2E Renamed Artist");
    await page.goto(artistsPath(artist.name));

    await artistRow(page, artist.name).getByText(artist.name).click();
    const nameInput = page.getByRole("table").getByRole("textbox");
    await nameInput.fill(newName);
    const renamed = waitForWrite(page, "artists");
    await nameInput.press("Enter");
    await renamed;

    await page.goto(artistsPath(newName));

    await expect(artistRow(page, newName)).toBeVisible();
  });

  test("archives a selected artist only once the archive is confirmed", async ({
    adminPage: page,
    artist,
  }) => {
    await page.goto(artistsPath(artist.name));

    await test.step("cancelling the archive keeps the artist", async () => {
      await selectArtist(page, artist.name);
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      await page
        .getByRole("alertdialog", { name: "Archive Artists" })
        .getByRole("button", { name: "Cancel" })
        .click();

      await page.reload();
      await expect(artistRow(page, artist.name)).toBeVisible();
    });

    await test.step("confirming the archive", async () => {
      await selectArtist(page, artist.name);
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      const archived = waitForWrite(page, "artists");
      await page
        .getByRole("alertdialog", { name: "Archive Artists" })
        .getByRole("button", { name: "Archive 1 Artist" })
        .click();
      await archived;
    });

    await test.step("the artist is gone after a reload", async () => {
      await page.reload();
      await expect(
        page.getByText("No artists found matching your search."),
      ).toBeVisible();
      await expect(artistRow(page, artist.name)).toHaveCount(0);
    });
  });
});

test.describe("Admin dashboard: sets", () => {
  test("creates a set that signed-out visitors see on the public sets page", async ({
    adminPage: page,
    edition,
    browser,
    baseURL,
    storageState,
  }) => {
    const setName = uniqueName("E2E Created Set");

    await test.step("add a music set with an artist", async () => {
      await page.goto(edition.adminSetsPath);
      await page.getByRole("button", { name: "Add Set" }).click();
      const dialog = page.getByRole("dialog", { name: "Create New Set" });
      await dialog.getByLabel(/^Type/).click();
      await page.getByRole("option", { name: "Music" }).click();
      await dialog.getByLabel("Artists in Set").click();
      await page
        .getByPlaceholder("Search artists...")
        .fill(edition.artist.name);
      await page.getByRole("option", { name: edition.artist.name }).click();
      await page.keyboard.press("Escape");
      await dialog.getByLabel("Set Name").fill(setName);
      await dialog.getByLabel("Stage").click();
      await page
        .getByRole("option", { name: edition.stages.north.name })
        .click();
      const created = waitForWrite(page, "sets");
      await dialog.getByRole("button", { name: "Create" }).click();
      await created;
      await expect(dialog).toBeHidden();
    });

    await test.step("it's in the admin table after a reload", async () => {
      await page.reload();
      await expect(setRow(page, setName)).toBeVisible();
    });

    await test.step("a signed-out visitor sees it on the public page", async () => {
      const visitor = await browser.newContext({ baseURL, storageState });
      try {
        const publicPage = await visitor.newPage();
        await publicPage.goto(edition.publicSetsPath);
        await expect(publicSetCard(publicPage, setName)).toBeVisible();
      } finally {
        await visitor.close();
      }
    });
  });

  test("edits a set's name, stage and time on the admin table and public page", async ({
    adminPage: page,
    edition,
    timedSet,
  }) => {
    const newName = uniqueName("E2E Edited Set");
    const newTime = "Aug 8, 22:00 - 23:15";

    await test.step("change the name, stage and time", async () => {
      await page.goto(edition.adminSetsPath);
      await page.getByRole("button", { name: `Edit ${timedSet.name}` }).click();
      const dialog = page.getByRole("dialog", { name: "Edit Set" });
      await dialog.getByLabel("Set Name").fill(newName);
      await dialog.getByLabel("Stage").click();
      await page
        .getByRole("option", { name: edition.stages.south.name })
        .click();
      await dialog.getByLabel("Start Time").fill("2025-08-08T22:00");
      await dialog.getByLabel("End Time").fill("2025-08-08T23:15");
      const updated = waitForWrite(page, "sets");
      await dialog.getByRole("button", { name: "Update" }).click();
      await updated;
      await expect(dialog).toBeHidden();
    });

    await test.step("the admin table shows the new values after a reload", async () => {
      await page.reload();
      const row = setRow(page, newName);
      await expect(await setCell(page, row, "Stage")).toHaveText(
        edition.stages.south.name,
      );
      await expect(await setCell(page, row, "Time")).toHaveText(newTime);
      await expect(setRow(page, timedSet.name)).toHaveCount(0);
    });

    await test.step("the public page shows the new values", async () => {
      await page.goto(edition.publicSetsPath);
      const card = publicSetCard(page, newName);
      await expect(card).toContainText(edition.stages.south.name);
      await expect(card).toContainText(newTime);
      await expect(publicSetCard(page, timedSet.name)).toHaveCount(0);
    });
  });

  test("shows a dash in the Time column for a set without times", async ({
    adminPage: page,
    edition,
    untimedSet,
  }) => {
    await page.goto(edition.adminSetsPath);

    const row = setRow(page, untimedSet.name);
    await expect(await setCell(page, row, "Time")).toHaveText("—");
  });

  test("archives a deleted set so it leaves the admin table and the public page", async ({
    adminPage: page,
    edition,
    timedSet,
  }) => {
    await test.step("the set starts out on the public page", async () => {
      await page.goto(edition.publicSetsPath);
      await expect(publicSetCard(page, timedSet.name)).toBeVisible();
    });

    await test.step("delete it from the admin table", async () => {
      await page.goto(edition.adminSetsPath);
      await page
        .getByRole("button", { name: `Delete ${timedSet.name}` })
        .click();
      const archived = waitForWrite(page, "sets");
      await page
        .getByRole("alertdialog", { name: "Delete this set?" })
        .getByRole("button", { name: "Delete" })
        .click();
      await archived;
    });

    await test.step("it's gone from the admin table after a reload", async () => {
      await page.reload();
      await expect(
        page.getByText("No sets found for the selected edition."),
      ).toBeVisible();
      await expect(setRow(page, timedSet.name)).toHaveCount(0);
    });

    await test.step("it's gone from the public page", async () => {
      await page.goto(edition.publicSetsPath);
      // An absent card proves nothing while the sets are still loading.
      await expect(page.getByText("No Artists Yet")).toBeVisible();
      await expect(publicSetCard(page, timedSet.name)).toHaveCount(0);
    });
  });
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

function artistsPath(name: string) {
  return `/admin/artists?q=${encodeURIComponent(name)}`;
}

async function openAddArtistDialog(page: Page) {
  await page.getByRole("button", { name: "Add Artist" }).click();
  const dialog = page.getByRole("dialog", { name: "Add New Artist" });
  await expect(dialog).toBeVisible();
  return dialog;
}

function artistRow(page: Page, name: string) {
  return page.getByRole("row").filter({ hasText: name });
}

async function selectArtist(page: Page, name: string) {
  await artistRow(page, name).getByRole("checkbox").check();
  await expect(page.getByText("1 selected").first()).toBeVisible();
}

function setRow(page: Page, name: string) {
  return page.getByRole("row").filter({ hasText: name });
}

/** The cell in `row` under the column headed `column`. */
async function setCell(page: Page, row: Locator, column: string) {
  await expect(row).toBeVisible();
  const headers = await page.getByRole("columnheader").allTextContents();
  const index = headers.findIndex((header) => header.trim() === column);
  if (index === -1) throw new Error(`No "${column}" column in the sets table`);
  return row.getByRole("cell").nth(index);
}

// Set cards have no role or accessible name of their own, so the existing
// test id is the only way to scope stage and time checks to one card.
function publicSetCard(page: Page, name: string) {
  return page.getByTestId("artist-item").filter({ hasText: name });
}

/** Resolves once the app's write to `table` succeeds, before any reload. */
function waitForWrite(page: Page, table: string) {
  return page.waitForResponse(
    (response) =>
      response.url().includes(`/rest/v1/${table}`) &&
      response.request().method() !== "GET" &&
      response.ok(),
  );
}

/** Collects every write request to `table` made from now on. */
function recordWrites(page: Page, table: string) {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes(`/rest/v1/${table}`) &&
      request.method() !== "GET" &&
      request.method() !== "HEAD"
    ) {
      writes.push(`${request.method()} ${request.url()}`);
    }
  });
  return writes;
}
