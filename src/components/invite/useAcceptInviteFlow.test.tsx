import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAcceptInviteFlow } from "./useAcceptInviteFlow";

const mutate = vi.fn();
let validation = { is_valid: true, reason: "valid", group_name: "G" };

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/api/invite-validation/useInviteValidationQuery", () => ({
  useInviteValidationQuery: () => ({ data: validation }),
}));
vi.mock("@/api/invite-validation/useAcceptInviteMutation", () => ({
  // New object each render, like TanStack's useMutation; mutate stays stable.
  useAcceptInviteMutation: () => ({ mutate }),
}));

describe("useAcceptInviteFlow", () => {
  beforeEach(() => {
    mutate.mockReset();
    validation = { is_valid: true, reason: "valid", group_name: "G" };
  });

  it("does not resubmit the same token after a terminal rejection", async () => {
    mutate.mockImplementation((_vars, opts) => {
      opts.onError(new Error("invite_already_used"));
    });

    const { rerender } = renderHook(() =>
      useAcceptInviteFlow("tok", "user-1", undefined),
    );
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    rerender();
    rerender();

    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it("submits again when another user signs in on the same page", async () => {
    const { rerender } = renderHook(
      (userId) => useAcceptInviteFlow("tok", userId, undefined),
      { initialProps: "user-1" },
    );
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));

    rerender("user-2");

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(2));
    expect(mutate.mock.lastCall?.[0]).toEqual({
      token: "tok",
      userId: "user-2",
    });
  });

  // Only the server knows whether this user is already a member or has used it.
  it("submits an exhausted invite so the server can answer for this user", async () => {
    validation = {
      is_valid: false,
      reason: "invite_overused",
      group_name: "G",
    };

    const { result } = renderHook(() =>
      useAcceptInviteFlow("tok", "user-1", undefined),
    );

    expect(result.current.isRedeemable).toBe(true);
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
  });

  it("does not submit an expired invite", () => {
    validation = { is_valid: false, reason: "invite_expired", group_name: "G" };

    const { result } = renderHook(() =>
      useAcceptInviteFlow("tok", "user-1", undefined),
    );

    expect(result.current.isRedeemable).toBe(false);
    expect(mutate).not.toHaveBeenCalled();
  });
});
