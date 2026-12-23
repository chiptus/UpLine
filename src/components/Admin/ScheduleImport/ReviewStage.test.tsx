import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReviewStage } from "./ReviewStage";
import { callDiffSchedule } from "@/services/scheduleImport/api";
import type { CsvRow, DiffResult } from "@/services/scheduleImport/types";

vi.mock("@/services/scheduleImport/api", () => ({
  callDiffSchedule: vi.fn(),
  callCommitSchedule: vi.fn(),
}));
vi.mock("@/api/stages/useStagesByEdition", () => ({
  useStagesByEditionQuery: () => ({
    data: [
      { id: "stage-main", name: "Main Stage" },
      { id: "stage-east", name: "Main Stage East" },
    ],
  }),
}));
vi.mock("./DiffReviewStep", () => ({
  DiffReviewStep: (props: {
    diff: DiffResult;
    canCommit: boolean;
    commitError: string | null;
    rediffError: string | null;
    onRetryRediff: () => void;
    onStageMismatchChange: (
      csvValue: string,
      resolution: { action: "map"; dbStageName: string },
    ) => void;
  }) => (
    <div>
      <span data-testid="watermark">{props.diff.watermark}</span>
      <span data-testid="can-commit">{String(props.canCommit)}</span>
      <span data-testid="commit-error">{props.commitError ?? ""}</span>
      <span data-testid="rediff-error">{props.rediffError ?? ""}</span>
      <button onClick={props.onRetryRediff}>retry re-diff</button>
      <button
        onClick={() =>
          props.onStageMismatchChange("Mainstage", {
            action: "map",
            dbStageName: "Main Stage East",
          })
        }
      >
        remap
      </button>
    </div>
  ),
}));

const rows: CsvRow[] = [
  { artists: [], setType: null, setName: "Fire Show", stage: "Mainstage" },
];

describe("ReviewStage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("re-runs the diff with the user's stage choice and shows the new result", async () => {
    vi.mocked(callDiffSchedule).mockResolvedValue(makeDiff("fresh-watermark"));
    renderStage();

    await userEvent.click(screen.getByText("remap"));

    expect(callDiffSchedule).toHaveBeenCalledWith("edition-1", "UTC", rows, {
      Mainstage: { action: "map", dbStageId: "stage-east" },
    });
    await waitFor(() =>
      expect(screen.getByTestId("watermark")).toHaveTextContent(
        "fresh-watermark",
      ),
    );
  });

  it("keeps committing blocked when the re-diff fails", async () => {
    vi.mocked(callDiffSchedule).mockRejectedValue(new Error("boom"));
    renderStage();

    await userEvent.click(screen.getByText("remap"));

    await waitFor(() => expect(callDiffSchedule).toHaveBeenCalled());
    expect(screen.getByTestId("can-commit")).toHaveTextContent("false");
  });

  it("reports a failed re-diff separately from commit errors and retries it with the current answers", async () => {
    vi.mocked(callDiffSchedule)
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(makeDiff("fresh-watermark"));
    renderStage();

    await userEvent.click(screen.getByText("remap"));

    await waitFor(() =>
      expect(screen.getByTestId("rediff-error")).toHaveTextContent("boom"),
    );
    expect(screen.getByTestId("commit-error")).toBeEmptyDOMElement();

    await userEvent.click(screen.getByText("retry re-diff"));

    expect(callDiffSchedule).toHaveBeenLastCalledWith(
      "edition-1",
      "UTC",
      rows,
      { Mainstage: { action: "map", dbStageId: "stage-east" } },
    );
    await waitFor(() =>
      expect(screen.getByTestId("can-commit")).toHaveTextContent("true"),
    );
    expect(screen.getByTestId("watermark")).toHaveTextContent(
      "fresh-watermark",
    );
    expect(screen.getByTestId("rediff-error")).toBeEmptyDOMElement();
  });

  it("blocks committing while the re-diff is in flight", async () => {
    vi.mocked(callDiffSchedule).mockReturnValue(new Promise(() => {}));
    renderStage();
    expect(screen.getByTestId("can-commit")).toHaveTextContent("true");

    await userEvent.click(screen.getByText("remap"));

    await waitFor(() =>
      expect(screen.getByTestId("can-commit")).toHaveTextContent("false"),
    );
  });
});

function makeDiff(watermark: string): DiffResult {
  return {
    watermark,
    summary: {
      newArtists: 0,
      newStages: 0,
      setsMatched: 0,
      setsToCreate: 0,
      setsOrphaned: 0,
    },
    newArtistNames: [],
    cleanOperations: {
      artistsToCreate: [],
      stagesToCreate: [],
      setsToCreate: [],
      setsToUpdate: [],
    },
    conflicts: {
      stageNameMismatches: [
        {
          csvValue: "Mainstage",
          closestDbValue: "Main Stage",
          dbStageId: "stage-main",
        },
      ],
      orphanedSets: [],
    },
  };
}

function renderStage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ReviewStage
        festivalEditionId="edition-1"
        initialDiff={makeDiff("initial")}
        rows={rows}
        timezone="UTC"
        currentRevealLevel="full"
        onCommitted={vi.fn()}
        onReset={vi.fn()}
      />
    </QueryClientProvider>,
  );
}
