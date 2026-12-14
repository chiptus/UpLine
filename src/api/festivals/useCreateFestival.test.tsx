import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { createTestQueryClient } from "@/test/withTestQuery";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useCreateFestivalMutation } from "./useCreateFestival";

const toast = vi.fn();
const single = vi.fn();

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      insert: () => ({ select: () => ({ single: () => single() }) }),
    }),
  },
}));

describe("useCreateFestivalMutation", () => {
  beforeEach(() => {
    toast.mockReset();
    single.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("tells the user the slug is taken when it loses a race to another festival", async () => {
    single.mockResolvedValue({
      data: null,
      error: {
        code: "23505",
        message:
          'duplicate key value violates unique constraint "festivals_slug_unique"',
      },
    });

    await createFestival();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: "Error",
        description:
          'A festival with the slug "boom" already exists. Choose a different slug.',
        variant: "destructive",
      }),
    );
  });

  it("keeps the generic message for other failures", async () => {
    single.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "permission denied" },
    });

    await createFestival();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: "Error",
        description: "Failed to create festival",
        variant: "destructive",
      }),
    );
  });
});

async function createFestival() {
  const client = createTestQueryClient();
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  const { result } = renderHook(() => useCreateFestivalMutation(), { wrapper });
  result.current.mutate({ name: "Boom", slug: "boom" });
  await waitFor(() => expect(result.current.isError).toBe(true));
}
