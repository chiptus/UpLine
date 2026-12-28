import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { groupsKeys } from "@/api/groups/types";
import { supabase } from "@/integrations/supabase/client";
import { createTestQueryClient, withTestQuery } from "@/test/withTestQuery";
import { CreateGroupDialog } from "./CreateGroupDialog";

const DUPLICATE_MESSAGE = "You already have a group with this name";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: vi.fn() },
}));

describe("CreateGroupDialog", () => {
  beforeEach(() => {
    vi.mocked(supabase.from).mockReset();
  });

  it("blocks a name the user already gave one of their groups", async () => {
    renderDialog([{ name: "Night Crew", is_creator: true }]);

    await submitName("  night CREW ");

    expect(await screen.findByText(DUPLICATE_MESSAGE)).toBeVisible();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("allows the name of someone else's group", async () => {
    stubInsertError({ code: "XXXXX", message: "boom" });
    renderDialog([{ name: "Night Crew", is_creator: false }]);

    await submitName("Night Crew");

    await vi.waitFor(() => expect(supabase.from).toHaveBeenCalled());
    expect(screen.queryByText(DUPLICATE_MESSAGE)).not.toBeInTheDocument();
  });

  it("shows the same message when the database rejects the name", async () => {
    stubInsertError({
      code: "23505",
      message:
        'duplicate key value violates unique constraint "groups_creator_name_unique"',
    });
    renderDialog([]);

    await submitName("Night Crew");

    expect(await screen.findByText(DUPLICATE_MESSAGE)).toBeVisible();
  });
});

function renderDialog(myGroups: { name: string; is_creator: boolean }[]) {
  const client = createTestQueryClient();
  client.setQueryDefaults(groupsKeys.all, { staleTime: Infinity });
  client.setQueryData(groupsKeys.myGroups("user-1"), myGroups);
  const Dialog = withTestQuery(CreateGroupDialog, client);

  render(<Dialog isOpen onOpenChange={vi.fn()} onGroupCreated={vi.fn()} />);
}

async function submitName(name: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Group Name"), name);
  await user.click(screen.getByRole("button", { name: "Create Group" }));
}

function stubInsertError(error: { code: string; message: string }) {
  const single = vi.fn().mockResolvedValue({ data: null, error });
  vi.mocked(supabase.from).mockReturnValue({
    insert: () => ({ select: () => ({ single }) }),
  } as unknown as ReturnType<typeof supabase.from>);
}
