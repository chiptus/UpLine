import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAcceptInviteFlow } from "./useAcceptInviteFlow";

const mutate = vi.fn();

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/api/invite-validation/useInviteValidationQuery", () => {
  const data = { is_valid: true, group_name: "G" };
  return { useInviteValidationQuery: () => ({ data }) };
});
vi.mock("@/api/invite-validation/useAcceptInviteMutation", () => ({
  // New object each render, like TanStack's useMutation; mutate stays stable.
  useAcceptInviteMutation: () => ({ mutate }),
}));

describe("useAcceptInviteFlow", () => {
  beforeEach(() => {
    mutate.mockReset();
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
});
