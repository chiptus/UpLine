import { describe, expect, it } from "vitest";
import { inviteFailureMessage } from "./useAcceptInviteMutation";

describe("inviteFailureMessage", () => {
  it("explains a repeat redemption of the same invite link", () => {
    expect(inviteFailureMessage("invite_already_used")).toMatch(
      /already used this invite/i,
    );
  });

  it("passes other reasons through unchanged", () => {
    expect(inviteFailureMessage("invite_expired")).toBe("invite_expired");
  });
});
