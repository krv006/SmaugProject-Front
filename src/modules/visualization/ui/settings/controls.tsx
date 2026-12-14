import type { ReactNode } from "react";
import { Input } from "@/shared/ui/input";

export function Select({
  label,
  value,
  change,
  children,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => change(e.target.value)}
        className="h-9 min-w-0 rounded-md border bg-surface px-2 text-sm font-normal focus-visible:ring-2 focus-visible:ring-ring"
      >
        {children}
      </select>
    </label>
  );
}

export function Text({
  label,
  value,
  change,
  max = 200,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  max?: number;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <Input
        value={value}
        onChange={(e) => change(e.target.value)}
        maxLength={max}
      />
    </label>
  );
}

export function Toggle({
  label,
  value,
  change,
  disabled,
}: {
  label: string;
  value: boolean;
  change: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => change(e.target.checked)}
        disabled={disabled}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  );
}
