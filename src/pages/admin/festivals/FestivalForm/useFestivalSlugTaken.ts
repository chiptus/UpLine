import { Control, useWatch } from "react-hook-form";
import { useFestivalSlugTakenQuery } from "@/api/festivals/useFestivalSlugTaken";
import { useCheckableSlug } from "@/hooks/useCheckableSlug";
import type { FestivalFormData } from "./festivalFormSchema";

/** `festivalId` is set only when editing, so the festival isn't flagged against its own slug. */
export function useIsFestivalSlugTaken(
  control: Control<FestivalFormData>,
  currentSlug: string,
  festivalId: string | undefined,
) {
  const slug = useWatch({ control, name: "slug" });
  const checkableSlug = useCheckableSlug(slug, currentSlug);
  const { data: taken } = useFestivalSlugTakenQuery(
    { slug: checkableSlug ?? "", excludeFestivalId: festivalId },
    { enabled: checkableSlug !== null },
  );
  return checkableSlug !== null && taken === true;
}
