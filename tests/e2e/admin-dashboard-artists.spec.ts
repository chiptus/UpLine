import { expect, mergeTests, type Page } from "@playwright/test";
import { test as artistsTest } from "../fixtures/artists";
import { test as usersTest } from "../fixtures/users";
import { uniqueName } from "../utils/uniqueName";
import { recordWrites, waitForWrite } from "./helpers/restWrites";

const test = mergeTests(usersTest, artistsTest);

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
