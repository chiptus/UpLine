import { useNow } from "@/hooks/useNow";
import { useRouteContext } from "@tanstack/react-router";
import {
  type FestivalPhase,
  getEffectiveFestivalPhase,
  getPhaseStatusText,
  phaseInputFromEdition,
} from "@/lib/festivalPhase";

export function useFestivalPhase(): {
  phase: FestivalPhase;
  statusText: string | null;
} {
  const { festival, edition } = useRouteContext({
    from: "/festivals/$festivalSlug/editions/$editionSlug",
  });

  const now = useNow();
  const phase = getEffectiveFestivalPhase(
    phaseInputFromEdition({ edition, timezone: festival.timezone, now }),
  );
  const statusText = getPhaseStatusText({
    phase,
    startDate: edition.start_date ?? null,
    timezone: festival.timezone,
    now,
  });

  return { phase, statusText };
}
