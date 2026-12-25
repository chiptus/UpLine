import { expect, type Page } from "@playwright/test";
import { test } from "../fixtures/setDetail";
import { signIn, usernameFromEmail } from "../utils/login";
import { addMemberToGroup, createGroupWithMember } from "../utils/groups";
import { VOTE_CONFIG, type VoteType } from "../../src/lib/votes/config";

test.describe("Set detail page", () => {
  test("shows the set's name, day and time, stage and genres", async ({
    page,
    setDetail,
  }) => {
    await goToSet(page, setDetail.timedSet);

    await expect(
      page.getByRole("group", { name: "Set schedule" }),
    ).toContainText("Aug 8, 20:00 - 21:30");
    await expect(page.getByText(setDetail.stage.name)).toBeVisible();
    await expect(
      page.getByText(setDetail.genre, { exact: true }),
    ).toBeVisible();
  });

  test("links to the artist's streaming profiles", async ({
    page,
    setDetail,
  }) => {
    await goToSet(page, setDetail.timedSet);

    await expect(
      page.getByRole("link", { name: /open in spotify/i }),
    ).toHaveAttribute("href", setDetail.artist.spotifyUrl);
    await expect(
      page.getByRole("link", { name: /open in soundcloud/i }),
    ).toHaveAttribute("href", setDetail.artist.soundcloudUrl);
  });

  test("renders an untimed set without a schedule row", async ({
    page,
    setDetail,
  }) => {
    await goToSet(page, setDetail.untimedSet);

    await expect(page.getByText(setDetail.stage.name)).toBeVisible();
    await expect(page.getByRole("group", { name: "Set schedule" })).toHaveCount(
      0,
    );
  });

  test("keeps a vote in sync with the group's votes and persists it", async ({
    page,
    setDetail,
  }) => {
    // The built-in page, unlike newUser's contexts, records a video on failure.
    const email = await signIn(page);
    await createGroupWithMember(email);
    await goToSet(page, setDetail.timedSet);

    const groupVoting = page.getByRole("region", { name: "Group Voting" });
    await expect(groupVoting).toContainText("No one in this group has voted");

    await voteButton(page, "mustGo").click();

    await expect(voteButton(page, "mustGo")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const ownGroupVote = groupVoting
      .getByRole("listitem")
      .filter({ hasText: usernameFromEmail(email) });
    await expect(ownGroupVote).toContainText(VOTE_CONFIG.mustGo.label);

    await voteButton(page, "interested").click();

    await expect(ownGroupVote).toContainText(VOTE_CONFIG.interested.label);

    await page.reload();

    await expect(voteButton(page, "interested")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(voteButton(page, "mustGo")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("shows a note to fellow group members only", async ({
    newUser,
    setDetail,
  }) => {
    const author = await newUser();
    const member = await newUser();
    const outsider = await newUser();
    const { groupId } = await createGroupWithMember(author.email);
    await addMemberToGroup(groupId, member.email);
    const note = `Note from ${author.email}`;

    await goToSet(author.page, setDetail.timedSet);
    await author.page.getByRole("button", { name: "Add Note" }).click();
    await author.page.getByPlaceholder(/add your thoughts/i).fill(note);
    await author.page.getByRole("button", { name: "Save Note" }).click();
    await expect(author.page.getByText(note)).toBeVisible();

    await goToSet(member.page, setDetail.timedSet);
    await expect(member.page.getByText(note)).toBeVisible();

    await goToSet(outsider.page, setDetail.timedSet);
    // The button renders only once notes have loaded, so the absence is real.
    await expect(
      outsider.page.getByRole("button", { name: "Add Note" }),
    ).toBeVisible();
    await expect(outsider.page.getByText(note)).toHaveCount(0);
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
