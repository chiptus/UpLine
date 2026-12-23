import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { asSetStatus, type SetType } from "@/api/sets/types";
import { cn } from "@/lib/utils";
import { SET_STATUS_LABELS } from "@/lib/setStatusLabels";
import { getSetTypeLabel } from "@/lib/setTypeLabels";
import { formatDateTime } from "@/lib/timeUtils";
import type {
  FieldChange,
  FieldKey,
} from "@/services/scheduleImport/getFestivalSetFieldChanges";

const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name",
  stage: "Stage",
  timeStart: "Start",
  timeEnd: "End",
  status: "Status",
  type: "Type",
  description: "Description",
};

export function SetChangeRow({
  change,
  timezone,
}: {
  change: FieldChange;
  timezone: string;
}) {
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="w-20 shrink-0 text-muted-foreground">
        {FIELD_LABELS[change.field]}
      </span>
      <div className="flex min-w-0 flex-wrap items-start gap-2">
        <Value change={change} value={change.stored} timezone={timezone} />
        <div className="flex min-w-0 items-start gap-2">
          <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
          <Value change={change} value={change.incoming} timezone={timezone} />
        </div>
      </div>
    </div>
  );
}

function Value({
  change,
  value,
  timezone,
}: {
  change: FieldChange;
  value: string | null;
  timezone: string;
}) {
  if (change.field === "type") {
    return <SetTypeChip setType={value as SetType | null} />;
  }
  const text = formatValue(change.field, value, timezone);
  if (!text) {
    return <span className="italic text-muted-foreground">none</span>;
  }
  return (
    <span className="min-w-0 whitespace-pre-line break-words">{text}</span>
  );
}

function formatValue(
  field: FieldKey,
  value: string | null,
  timezone: string,
): string | null {
  if (field === "timeStart" || field === "timeEnd") {
    return formatDateTime(value, { timezone, showYear: true });
  }
  if (field === "status" && value !== null) {
    return SET_STATUS_LABELS[asSetStatus(value)];
  }
  return value;
}

function SetTypeChip({ setType }: { setType: SetType | null }) {
  if (setType === null) {
    return (
      <Badge variant="outline" className="shrink-0 text-muted-foreground">
        No type
      </Badge>
    );
  }
  const { icon: Icon, label, color } = getSetTypeLabel(setType);
  return (
    <Badge variant="secondary" className="gap-1 shrink-0">
      <Icon className={cn("h-3 w-3", color)} />
      {label}
    </Badge>
  );
}
