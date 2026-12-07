import { useNow } from "@/hooks/useNow";
import { useRouteContext } from "@tanstack/react-router";
import {
  type FestivalPhase,
  getEffectiveFestivalPhase,
  getCountdownText,
  phaseInputFromEdition,
} from "@/lib/festivalPhase";

export function useFestivalPhase(): {
  phase: FestivalPhase;
  countdownText: string | null;
} {
  const { festival, edition } = useRouteContext({
    from: "/festivals/$festivalSlug/editions/$editionSlug",
  });

  const now = useNow();
  const phase = getEffectiveFestivalPhase(
    phaseInputFromEdition({ edition, timezone: festival.timezone, now }),
  );
  const countdownText = getCountdownText({
    phase,
    startDate: edition.start_date ?? null,
    timezone: festival.timezone,
    now,
  });

  return { phase, countdownText };
}
