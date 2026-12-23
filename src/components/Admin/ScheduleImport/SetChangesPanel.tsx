import { Pencil } from "lucide-react";
import {
  type DiffResult,
  type StageMismatchResolution,
} from "@/services/scheduleImport/types";
import { getFestivalSetFieldChanges } from "@/services/scheduleImport/getFestivalSetFieldChanges";
import { SetChangeRow } from "./SetChangeRow";

type Props = {
  setsToCreate: DiffResult["cleanOperations"]["setsToCreate"];
  setsToUpdate: DiffResult["cleanOperations"]["setsToUpdate"];
  timezone: string;
  stageMismatchResolutions: Record<string, StageMismatchResolution>;
};

export function SetChangesPanel({
  setsToCreate,
  setsToUpdate,
  timezone,
  stageMismatchResolutions,
}: Props) {
  const changed = setsToUpdate
    .map((set) => ({
      set,
      changes: getFestivalSetFieldChanges(set, stageMismatchResolutions),
    }))
    .filter(({ changes }) => changes.length > 0);
  const anyTyped =
    setsToCreate.some((s) => s.setType !== null) ||
    setsToUpdate.some((s) => s.setType !== null);

  if (setsToUpdate.length === 0 && !anyTyped) return null;

  const unchangedCount = setsToUpdate.length - changed.length;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Pencil className="h-4 w-4 text-muted-foreground" />
        {changed.length > 0
          ? `${changed.length} existing set${changed.length !== 1 ? "s" : ""} changing`
          : "No changes to existing sets"}
      </div>

      <p className="text-xs text-muted-foreground">
        {unchangedCount > 0 &&
          `${unchangedCount} matched ${unchangedCount !== 1 ? "sets are" : "set is"} identical to what is stored. `}
        Rows with a blank type keep whatever type the matched set already has.
      </p>

      {changed.length > 0 && (
        <div className="divide-y rounded-lg border">
          {changed.map(({ set, changes }) => (
            <div key={set.id} className="space-y-1 px-4 py-2">
              <p className="text-sm font-medium truncate">
                {set.previous.name}
              </p>
              {changes.map((change) => (
                <SetChangeRow
                  key={change.field}
                  change={change}
                  timezone={timezone}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
