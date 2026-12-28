import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DUPLICATE_GROUP_NAME_MESSAGE } from "@/api/groups/duplicateGroupName";
import { AuthProvider } from "@/contexts/AuthContext";
import {
  registerCleanup,
  renderWithQueryClient,
  testSupabase,
  waitForQueriesSettled,
} from "@/test/integration/harness";
import { signInAsTestUser } from "@/test/integration/fixtures/auth";
import {
  addGroupMember,
  createGroup,
} from "@/test/integration/fixtures/groups";
import { CreateGroupDialog } from "./CreateGroupDialog";

describe("CreateGroupDialog", () => {
  it("blocks a name the user already gave one of their groups", async () => {
    const userId = await signInAsTestUser();
    const name = `Night Crew ${crypto.randomUUID()}`;
    await addGroupMember(await createGroup(userId, { name }), userId);
    const { onGroupCreated } = await renderDialog();

    await submitName(`  ${name.toUpperCase()} `);

    expect(await screen.findByText(DUPLICATE_GROUP_NAME_MESSAGE)).toBeVisible();
    expect(onGroupCreated).not.toHaveBeenCalled();
  });

  it("allows the name of someone else's group", async () => {
    const userId = await signInAsTestUser();
    const name = `Night Crew ${crypto.randomUUID()}`;
    const theirGroupId = await createGroup(crypto.randomUUID(), { name });
    await addGroupMember(theirGroupId, userId);
    registerCreatedGroupsCleanup(userId);
    const { onGroupCreated } = await renderDialog();

    await submitName(name);

    await waitFor(() => expect(onGroupCreated).toHaveBeenCalledOnce());
  });

  it("shows the same message when only the database knows the name", async () => {
    const userId = await signInAsTestUser();
    // Not a member, so the form's own list of groups doesn't include it.
    const name = `Night Crew ${crypto.randomUUID()}`;
    await createGroup(userId, { name });
    const { onGroupCreated } = await renderDialog();

    await submitName(name);

    expect(await screen.findByText(DUPLICATE_GROUP_NAME_MESSAGE)).toBeVisible();
    expect(onGroupCreated).not.toHaveBeenCalled();
  });
});

/** Renders the dialog once the signed-in user's groups have loaded. */
async function renderDialog() {
  const onGroupCreated = vi.fn();
  const { queryClient } = renderWithQueryClient(
    <AuthProvider>
      <CreateGroupDialog
        isOpen
        onOpenChange={vi.fn()}
        onGroupCreated={onGroupCreated}
      />
    </AuthProvider>,
  );
  await waitFor(() =>
    expect(queryClient.getQueryCache().getAll()).not.toHaveLength(0),
  );
  await waitForQueriesSettled(queryClient);

  return { onGroupCreated };
}

async function submitName(name: string) {
  await userEvent.type(screen.getByLabelText("Group Name"), name);
  await userEvent.click(screen.getByRole("button", { name: "Create Group" }));
}

/** For groups the dialog itself creates. */
function registerCreatedGroupsCleanup(userId: string) {
  registerCleanup(async () => {
    const { error } = await testSupabase
      .from("groups")
      .delete()
      .eq("created_by", userId);
    if (error) throw error;
  });
}
