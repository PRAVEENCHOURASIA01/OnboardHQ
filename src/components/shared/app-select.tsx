"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

const EMPTY = "__empty__";

interface AppSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  /** Label for the "" value, e.g. "All statuses" or "Unassigned". Omit to disallow "". */
  emptyLabel?: string;
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
  "aria-label"?: string;
  size?: "sm" | "default";
}

/** Thin wrapper over the Base UI select that supports an "empty" option. */
export function AppSelect({
  value,
  onValueChange,
  options,
  emptyLabel,
  placeholder,
  className,
  id,
  disabled,
  invalid,
  size,
  ...rest
}: AppSelectProps) {
  const all = emptyLabel !== undefined ? [{ value: EMPTY, label: emptyLabel }, ...options] : options;
  const items = Object.fromEntries(all.map((o) => [o.value, o.label]));
  const current = value === "" ? (emptyLabel !== undefined ? EMPTY : null) : value;

  return (
    <Select
      items={items}
      value={current}
      onValueChange={(v) => onValueChange(v === EMPTY || v === null ? "" : String(v))}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        size={size}
        aria-label={rest["aria-label"]}
        aria-invalid={invalid || undefined}
        className={cn("bg-card w-full min-w-0", className)}
      >
        <SelectValue placeholder={placeholder ?? "Select…"} />
      </SelectTrigger>
      <SelectContent>
        {all.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
