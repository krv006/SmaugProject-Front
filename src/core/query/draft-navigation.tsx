import { useRef } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { useLabels } from "./labels";

export function useDraftNavigation(dirty: boolean, running: boolean) {
  const leaving = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !leaving.current &&
      (dirty || running) &&
      currentLocation.key !== nextLocation.key,
  );
  useBeforeUnload((event) => {
    if (dirty || running) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  return { leaving, blocker };
}
export function DiscardDraft({
  blocker,
}: Pick<ReturnType<typeof useDraftNavigation>, "blocker">) {
  const { l, t } = useLabels();
  return (
    <Dialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => {
        if (!open) blocker.reset?.();
      }}
    >
      <DialogContent>
        <DialogTitle>{l("discard")}</DialogTitle>
        <DialogDescription>{l("discardHint")}</DialogDescription>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            {t("cancel")}
          </Button>
          <Button variant="destructive" onClick={() => blocker.proceed?.()}>
            {l("leave")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
