import {
  test,
  expect,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";
import { generateTestEmail, signIn, usernameFromEmail } from "../utils/login";
import { addMemberToGroup, createGroupWithMember } from "../utils/groups";
import { VOTE_CONFIG, type VoteType } from "../../src/lib/votes/config";

// Seeded via supabase/seed.sql: "[TEST] Set Detail Festival", UTC, fully revealed.
const SETS_PATH = "/festivals/test-set-detail/editions/2025/sets";
const TIMED_SET = {
  name: "[TEST] Detail Timed Set",
  path: `${SETS_PATH}/test-detail-timed-set`,
};
const UNTIMED_SET = {
  name: "[TEST] Detail Untimed Set",
  path: `${SETS_PATH}/test-detail-untimed-set`,
};

test.describe("Set detail page", () => {
  test("shows the set's name, day and time, stage and genres", async ({
    page,
  }) => {
    await goToSet(page, TIMED_SET);

    await expect(page.getByTestId("set-schedule")).toContainText(
      "Aug 8, 20:00 - 21:30",
    );
    await expect(page.getByText("Detail Stage")).toBeVisible();
    await expect(page.getByText("Techno", { exact: true })).toBeVisible();
  });

  test("links to the artist's streaming profiles", async ({ page }) => {
    await goToSet(page, TIMED_SET);

    await expect(
      page.getByRole("link", { name: /open in spotify/i }),
    ).toHaveAttribute("href", "https://open.spotify.com/artist/testdetail");
    await expect(
      page.getByRole("link", { name: /open in soundcloud/i }),
    ).toHaveAttribute("href", "https://soundcloud.com/testdetail");
  });

  test("renders an untimed set without a schedule row", async ({ page }) => {
    await goToSet(page, UNTIMED_SET);

    await expect(page.getByText("Detail Stage")).toBeVisible();
    await expect(page.getByTestId("set-schedule")).toHaveCount(0);
  });

  test("keeps a vote in sync with the group's votes and persists it", async ({
    page,
  }) => {
    const email = generateTestEmail();
    await signIn(page, email);
    await createGroupWithMember(email);
    await goToSet(page, TIMED_SET);

    const groupVoting = page.getByTestId("group-voting");
    await expect(groupVoting).toContainText("No one in this group has voted");

    await voteButton(page, "mustGo").click();

    await expect(voteButton(page, "mustGo")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(groupVoting).toContainText(usernameFromEmail(email));

    await page.reload();

    await expect(voteButton(page, "mustGo")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(voteButton(page, "interested")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("shows a note to fellow group members only", async ({
    browser,
    baseURL,
    storageState,
  }) => {
    const contextOptions = { baseURL, storageState };
    const [author, member, outsider] = await Promise.all([
      openSignedInPage(browser, contextOptions),
      openSignedInPage(browser, contextOptions),
      openSignedInPage(browser, contextOptions),
    ]);
    const { groupId } = await createGroupWithMember(author.email);
    await addMemberToGroup(groupId, member.email);
    const note = `Note from ${author.email}`;

    await goToSet(author.page, TIMED_SET);
    await author.page.getByRole("button", { name: "Add Note" }).click();
    await author.page.getByPlaceholder(/add your thoughts/i).fill(note);
    await author.page.getByRole("button", { name: "Save Note" }).click();
    await expect(author.page.getByText(note)).toBeVisible();

    await goToSet(member.page, TIMED_SET);
    await expect(member.page.getByText(note)).toBeVisible();

    await goToSet(outsider.page, TIMED_SET);
    // The button renders only once notes have loaded, so the absence is real.
    await expect(
      outsider.page.getByRole("button", { name: "Add Note" }),
    ).toBeVisible();
    await expect(outsider.page.getByText(note)).toHaveCount(0);

    await Promise.all(
      [author, member, outsider].map(({ page }) => page.context().close()),
    );
  });
});

async function goToSet(page: Page, set: { name: string; path: string }) {
  await page.goto(set.path);

  await expect(page.getByRole("heading", { name: set.name })).toBeVisible({
    timeout: 20000,
  });
}

function voteButton(page: Page, voteType: VoteType) {
  return page.getByTitle(VOTE_CONFIG[voteType].label, { exact: true });
}

async function openSignedInPage(
  browser: Browser,
  contextOptions: BrowserContextOptions,
) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const email = await signIn(page);
  return { page, email };
}
