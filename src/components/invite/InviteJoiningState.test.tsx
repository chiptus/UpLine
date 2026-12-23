import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InviteRejectedError } from "@/api/invite-validation/useAcceptInviteMutation";
import { InviteJoiningState } from "./InviteJoiningState";

describe("InviteJoiningState", () => {
  it("offers no retry when the invite itself was refused", () => {
    renderWithError(new InviteRejectedError("Already used"));

    expect(screen.getByText("Already used")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Continue to app" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("offers a retry when joining failed for another reason", () => {
    renderWithError(new Error("Failed to join group"));

    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});

function renderWithError(error: Error) {
  render(
    <InviteJoiningState
      groupName="G"
      isPending={false}
      error={error}
      onRetry={vi.fn()}
      onContinue={vi.fn()}
    />,
  );
}
