import type { QuestionOut } from "@/shared/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { AnalyticalQuery } from "./execution";
import { useLabels } from "./labels";
import type { ExecutionResult } from "./results";

export type VisualizationInput = {
  title: string;
  execution: ExecutionResult<AnalyticalQuery>;
  question?: Pick<QuestionOut, "id" | "viz_type" | "viz_settings">;
};

export function VisualizationPreview({
  value,
  close,
}: {
  value: VisualizationInput;
  close: () => void;
}) {
  const { l } = useLabels();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{l("visualize")}</DialogTitle>
        <DialogDescription>{value.title || l("draft")}</DialogDescription>
        <p>
          {l("suggested")} <code>{value.execution.data.suggested_viz}</code>
        </p>
      </DialogContent>
    </Dialog>
  );
}
