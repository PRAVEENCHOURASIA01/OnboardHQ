"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryParams } from "@/hooks/use-query-params";

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  noun,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  noun: string;
}) {
  const { setParams, isPending } = useQueryParams();
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const go = (p: number) => setParams({ page: p === 1 ? null : String(p) }, { resetPage: false });

  return (
    <div className="text-muted-foreground flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs">
      <span className="tabular-nums">
        {from}–{to} of {total} {noun}
      </span>
      <div className="flex items-center gap-1">
        <span className="mr-2 hidden tabular-nums sm:inline">
          Page {page} of {pageCount}
        </span>
        <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page <= 1 || isPending} onClick={() => go(page - 1)}>
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next page"
          disabled={page >= pageCount || isPending}
          onClick={() => go(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
