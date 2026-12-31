import type { ScheduleFilterCriteria } from "./scheduleFilter";
import type { ScheduleDay, ScheduleSet } from "@/hooks/useScheduleData";

export const TIMEZONE = "Europe/Lisbon";

export function makeSet(overrides: Partial<ScheduleSet> = {}): ScheduleSet {
  return {
    id: "set-1",
    name: "A set",
    artists: [],
    setType: null,
    votes: [],
    startTime: new Date("2024-07-15T10:00:00Z"),
    ...overrides,
  };
}

export function makeDay(overrides: Partial<ScheduleDay> = {}): ScheduleDay {
  return {
    date: "2024-07-15",
    displayDate: "Monday, Jul 15",
    stages: [
      {
        id: "stage-1",
        name: "Main Stage",
        stage_order: 1,
        sets: [makeSet()],
      },
    ],
    ...overrides,
  };
}

export function baseCriteria(
  overrides: Partial<ScheduleFilterCriteria> = {},
): ScheduleFilterCriteria {
  return {
    day: "all",
    time: "all",
    stages: [],
    ...overrides,
  };
}
