import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  SearchX,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";

const tones = {
  success: { icon: CircleCheck, style: "bg-success-bg text-success" },
  warning: { icon: TriangleAlert, style: "bg-warning-bg text-warning" },
  danger: { icon: CircleAlert, style: "bg-danger-bg text-danger" },
  info: { icon: Info, style: "bg-info-bg text-info" },
};

export function Alert({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
}) {
  const { icon: Icon, style } = tones[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-md p-3 text-sm", style)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function DataState({
  state,
  title,
  children,
}: {
  state: "loading" | "empty" | "error";
  title: string;
  children?: ReactNode;
}) {
  const Icon = { loading: LoaderCircle, empty: SearchX, error: CircleAlert }[
    state
  ];
  return (
    <div
      role={state === "error" ? "alert" : "status"}
      className="flex flex-col items-center gap-2 p-5 text-center"
    >
      <Icon
        aria-hidden
        className={cn(
          "size-5 text-muted-foreground",
          state === "loading" && "animate-spin",
          state === "error" && "text-danger",
        )}
      />
      <strong className="component-title">{title}</strong>
      {children}
    </div>
  );
}

export function NullValue() {
  return <span className="metadata font-mono text-muted-foreground">NULL</span>;
}
