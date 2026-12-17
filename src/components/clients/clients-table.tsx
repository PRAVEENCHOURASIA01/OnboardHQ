"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Building2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type AppColumnDef } from "@/components/shared/data-table";
import { ClearFiltersButton, FilterSelect, SearchInput } from "@/components/shared/table-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/badges";
import { ProgressBar } from "@/components/shared/progress-bar";
import { AppSelect } from "@/components/shared/app-select";
import { useQueryParams } from "@/hooks/use-query-params";
import { CLIENT_STATUSES, STATUS_LABELS } from "@/lib/domain/status";
import { formatDate, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ClientListQuery } from "@/lib/validations/client";
import type { ClientRow, Manager, Paginated } from "@/types/domain";
import { TimeAgo } from "@/components/shared/time";

const SORT_OPTIONS = [
  { value: "updated_at", label: "Last updated" },
  { value: "start_date", label: "Start date" },
  { value: "target_completion_date", label: "Target date" },
  { value: "brand_name", label: "Brand name" },
];

const columns: AppColumnDef<ClientRow>[] = [
  {
    id: "brand",
    header: "Brand",
    cell: ({ row }) => {
      const c = row.original;
      return (
        <div className="min-w-40">
          <Link href={`/clients/${c.id}`} className="text-foreground hover:text-primary font-medium">
            {c.brand_name}
          </Link>
          <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
            {c.business_type ?? "—"}
            {c.open_blockers > 0 && (
              <span className="inline-flex items-center gap-0.5 text-amber-700">
                <AlertTriangle className="size-3" /> {c.open_blockers}
              </span>
            )}
          </div>
        </div>
      );
    },
  },
  {
    id: "contact",
    header: "Contact",
    cell: ({ row }) => (
      <div className="min-w-36">
        <div className="text-foreground">{row.original.contact_person}</div>
        <a href={`mailto:${row.original.email}`} className="text-muted-foreground hover:text-primary text-xs">
          {row.original.email}
        </a>
      </div>
    ),
  },
  {
    id: "phone",
    header: "Phone",
    cell: ({ row }) => <span className="text-muted-foreground whitespace-nowrap">{row.original.phone ?? "—"}</span>,
    meta: { headerClassName: "hidden xl:table-cell", cellClassName: "hidden xl:table-cell" },
  },
  { id: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.onboarding_status} /> },
  {
    id: "manager",
    header: "Manager",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{row.original.manager_name ?? <span className="text-muted-foreground">Unassigned</span>}</span>
    ),
    meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
  },
  {
    id: "start",
    header: "Start",
    cell: ({ row }) => <span className="text-muted-foreground whitespace-nowrap tabular-nums">{formatDate(row.original.start_date)}</span>,
    meta: { headerClassName: "hidden lg:table-cell", cellClassName: "hidden lg:table-cell" },
  },
  {
    id: "target",
    header: "Target",
    cell: ({ row }) => {
      const c = row.original;
      const late = c.onboarding_status !== "completed" && c.target_completion_date !== null && c.target_completion_date < todayISO();
      return (
        <span
          className={cn("whitespace-nowrap tabular-nums", late ? "font-medium text-red-600" : "text-muted-foreground")}
          title={late ? "Past target date" : undefined}
        >
          {formatDate(c.target_completion_date)}
        </span>
      );
    },
    meta: { headerClassName: "hidden lg:table-cell", cellClassName: "hidden lg:table-cell" },
  },
  { id: "progress", header: "Progress", cell: ({ row }) => <ProgressBar value={row.original.progress} className="w-32" /> },
  {
    id: "updated",
    header: "Updated",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-xs whitespace-nowrap">
        <TimeAgo value={row.original.updated_at} />
      </span>
    ),
    meta: { headerClassName: "hidden 2xl:table-cell", cellClassName: "hidden 2xl:table-cell" },
  },
];

export function ClientsTable({ result, managers, query }: { result: Paginated<ClientRow>; managers: Manager[]; query: ClientListQuery }) {
  const router = useRouter();
  const { setParams, isPending } = useQueryParams();
  const filtered = Boolean(query.q || query.status || query.manager);

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
      <div className="flex flex-col gap-2 border-b p-3 lg:flex-row lg:items-center">
        <SearchInput placeholder="Search brand or contact…" />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <FilterSelect
            param="status"
            label="Filter by status"
            allLabel="All statuses"
            options={CLIENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
          />
          <FilterSelect
            param="manager"
            label="Filter by manager"
            allLabel="All managers"
            options={[...managers.map((m) => ({ value: m.id, label: m.full_name })), { value: "unassigned", label: "Unassigned" }]}
          />
        </div>
        <ClearFiltersButton params={["q", "status", "manager"]} />
        <div className="flex items-center gap-1 lg:ml-auto">
          <span className="text-muted-foreground text-xs">Sort</span>
          <AppSelect
            aria-label="Sort by"
            size="sm"
            className="w-36"
            value={query.sort}
            options={SORT_OPTIONS}
            onValueChange={(v) => setParams({ sort: v === "updated_at" ? null : v })}
          />
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={query.dir === "asc" ? "Sorted ascending" : "Sorted descending"}
            title={query.dir === "asc" ? "Ascending" : "Descending"}
            onClick={() => setParams({ dir: query.dir === "asc" ? null : "asc" })}
          >
            {query.dir === "asc" ? <ArrowUpNarrowWide /> : <ArrowDownWideNarrow />}
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={result.rows}
        isPending={isPending}
        onRowClick={(c) => router.push(`/clients/${c.id}`)}
        rowClassName={(c) =>
          c.onboarding_status === "on_hold" ? "bg-red-50/40 hover:bg-red-50/70 shadow-[inset_3px_0_0_var(--color-red-400)]" : undefined
        }
        empty={
          filtered ? (
            <EmptyState
              icon={Building2}
              title="No clients match these filters"
              description="Try a different search term or clear the filters."
            />
          ) : (
            <EmptyState icon={Building2} title="No clients yet" description="Add your first e-commerce brand to start its onboarding." />
          )
        }
      />
      <Pagination page={result.page} pageCount={result.pageCount} total={result.total} pageSize={result.pageSize} noun="clients" />
    </div>
  );
}
