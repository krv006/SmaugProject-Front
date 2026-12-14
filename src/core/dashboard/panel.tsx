import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
export function Panel({
  title,
  close,
  children,
  busy = false,
  focus,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
  focus?: () => HTMLElement | null;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent
        className="max-h-[85vh] overflow-auto"
        onOpenAutoFocus={
          focus
            ? (event) => {
                const target = focus();
                if (target) {
                  event.preventDefault();
                  target.focus();
                }
              }
            : undefined
        }
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
