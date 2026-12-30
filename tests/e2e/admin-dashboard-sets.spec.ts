import { expect, mergeTests, type Locator, type Page } from "@playwright/test";
import { test as setsTest } from "../fixtures/sets";
import { test as usersTest } from "../fixtures/users";
import { uniqueName } from "../utils/uniqueName";
import { waitForWrite } from "./helpers/restWrites";

const test = mergeTests(usersTest, setsTest);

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
