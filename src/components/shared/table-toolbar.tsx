"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AppSelect, type SelectOption } from "./app-select";
import { useQueryParams } from "@/hooks/use-query-params";

/** Debounced search box bound to a URL parameter. */
export function SearchInput({ param = "q", placeholder }: { param?: string; placeholder: string }) {
  const { searchParams, setParams } = useQueryParams();
  const urlValue = searchParams.get(param) ?? "";
  const [value, setValue] = useState(urlValue);
  const lastPushed = useRef(urlValue);

  // Keep the box in sync when the URL changes elsewhere (e.g. "Clear filters").
  useEffect(() => {
    if (urlValue !== lastPushed.current) {
      lastPushed.current = urlValue;
      setValue(urlValue);
    }
  }, [urlValue]);

  useEffect(() => {
    if (value === lastPushed.current) return;
    const t = setTimeout(() => {
      lastPushed.current = value;
      setParams({ [param]: value.trim() || null });
    }, 300);
    return () => clearTimeout(t);
  }, [value, param, setParams]);

  return (
    <div className="relative w-full sm:w-64">
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" aria-hidden />
      <Input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="bg-card h-8 pl-8"
      />
    </div>
  );
}

export function FilterSelect({
  param,
  options,
  allLabel,
  label,
  defaultValue = "",
  className,
}: {
  param: string;
  options: readonly SelectOption[];
  allLabel: string;
  label: string;
  /** Value used when the param is absent (lets "open tasks" be the default view). */
  defaultValue?: string;
  className?: string;
}) {
  const { searchParams, setParams } = useQueryParams();
  const raw = searchParams.get(param);
  const value = raw === null ? defaultValue : raw === "all" ? "" : raw;
  return (
    <AppSelect
      aria-label={label}
      value={value}
      size="sm"
      onValueChange={(v) => setParams({ [param]: v === defaultValue ? null : v === "" ? "all" : v })}
      options={options}
      emptyLabel={allLabel}
      className={className ?? "w-full sm:w-44"}
    />
  );
}

export function ClearFiltersButton({ params }: { params: string[] }) {
  const { searchParams, clear } = useQueryParams();
  const active = params.some((p) => searchParams.has(p));
  if (!active) return null;
  return (
    <Button variant="ghost" size="sm" onClick={() => clear(params)} className="text-muted-foreground">
      <X /> Clear filters
    </Button>
  );
}
