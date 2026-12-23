import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import {
  createQueryWrapper,
  registerCleanup,
  testSupabase,
} from "@/test/integration/harness";
import { signInAsTestUser } from "@/test/integration/fixtures/auth";
import { grantAdminRole } from "@/test/integration/fixtures/adminRoles";
import { createFestival } from "@/test/integration/fixtures/festivals";
import { useCreateFestivalMutation } from "./useCreateFestival";

const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

describe("useCreateFestivalMutation", () => {
  it("creates a festival as an admin", async () => {
    await signInAsAdmin();
    const slug = `new-festival-${crypto.randomUUID()}`;

    const result = await createViaHook({ name: "New Festival", slug });

    expect(result.current.isSuccess).toBe(true);
    registerCleanup(async () => {
      await testSupabase.from("festivals").delete().eq("slug", slug);
    });
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Festival created successfully" }),
    );
  });

  it("names the slug in the toast when another festival already uses it", async () => {
    await signInAsAdmin();
    const existing = await createFestival();

    const result = await createViaHook({
      name: "Duplicate",
      slug: existing.slug,
    });

    expect(result.current.isError).toBe(true);
    expect(toast).toHaveBeenCalledWith({
      title: "Error",
      description: `A festival with the slug "${existing.slug}" already exists. Choose a different slug.`,
      variant: "destructive",
    });
  });
});

async function signInAsAdmin() {
  toast.mockReset();
  const userId = await signInAsTestUser();
  await grantAdminRole(userId);
}

async function createViaHook(festival: { name: string; slug: string }) {
  const { result } = renderHook(() => useCreateFestivalMutation(), {
    wrapper: createQueryWrapper(),
  });
  result.current.mutate(festival);
  await waitFor(() =>
    expect(result.current.isSuccess || result.current.isError).toBe(true),
  );
  return result;
}
