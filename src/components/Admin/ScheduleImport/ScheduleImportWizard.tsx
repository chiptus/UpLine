import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type CommitResult,
  type CsvRow,
  type DiffResult,
} from "@/services/scheduleImport/types";
import type { RevealLevel } from "@/lib/scheduleReveal";
import { CsvUploadStep } from "./CsvUploadStep";
import { ReviewStage } from "./ReviewStage";
import { CommitResultCard } from "./CommitResultCard";

type Props = {
  festivalEditionId: string;
  currentRevealLevel: RevealLevel;
  defaultTimezone?: string;
};

type WizardState =
  | { step: "upload" }
  | { step: "review"; diff: DiffResult; timezone: string; rows: CsvRow[] }
  | { step: "result"; result: CommitResult };

export function ScheduleImportWizard({
  festivalEditionId,
  currentRevealLevel,
  defaultTimezone,
}: Props) {
  const [state, setState] = useState<WizardState>({ step: "upload" });

  function reset() {
    setState({ step: "upload" });
  }

  if (state.step === "upload") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Import Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <CsvUploadStep
            festivalEditionId={festivalEditionId}
            defaultTimezone={defaultTimezone}
            onDiffReady={(diff, timezone, rows) =>
              setState({ step: "review", diff, timezone, rows })
            }
          />
        </CardContent>
      </Card>
    );
  }

  if (state.step === "review") {
    return (
      <ReviewStage
        festivalEditionId={festivalEditionId}
        initialDiff={state.diff}
        rows={state.rows}
        timezone={state.timezone}
        currentRevealLevel={currentRevealLevel}
        onCommitted={(result) => setState({ step: "result", result })}
        onReset={reset}
      />
    );
  }

  return <CommitResultCard result={state.result} onReset={reset} />;
}
