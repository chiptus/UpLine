import { describe, expect, it } from "vitest";
import { inviteFailureMessage } from "./useAcceptInviteMutation";

describe("inviteFailureMessage", () => {
  it("explains a repeat redemption of the same invite link", () => {
    expect(inviteFailureMessage("invite_already_used")).toMatch(
      /already used this invite/i,
    );
  });

  it("explains that a used-up link is at its limit", () => {
    expect(inviteFailureMessage("invite_overused")).toMatch(
      /reached its limit/i,
    );
  });

  it("passes other reasons through unchanged", () => {
    expect(inviteFailureMessage("invite_expired")).toBe("invite_expired");
  });
});
