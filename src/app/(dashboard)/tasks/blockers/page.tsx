import type { Metadata } from "next";
import { listBlockers } from "@/lib/services/blockers";
import { getFormContext } from "@/lib/services/form-context";
import { blockerListQuerySchema } from "@/lib/validations/blocker";
import { param } from "@/lib/search-params";
import { BLOCKER_SEVERITIES, SEVERITY_LABELS } from "@/lib/domain/blockers";
import { ClearFiltersButton, FilterSelect, SearchInput } from "@/components/shared/table-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { BlockersTable } from "@/components/blockers/blockers-table";
import { NewBlockerButton } from "@/components/blockers/new-blocker-button";

export const metadata: Metadata = { title: "Blockers" };

export default async function BlockersPage({ searchParams }: PageProps<"/tasks/blockers">) {
  const raw = await searchParams;
  const query = blockerListQuerySchema.parse({
    q: param(raw.q) ?? "",
    status: raw.status === undefined ? "unresolved" : param(raw.status),
    severity: param(raw.severity) ?? "",
    page: param(raw.page),
  });
  const [result, context] = await Promise.all([listBlockers(query), getFormContext()]);
  const filtered = Boolean(query.q || query.severity || query.status !== "unresolved");

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
      <div className="flex flex-col gap-2 border-b p-3 lg:flex-row lg:items-center">
        <SearchInput placeholder="Search blockers…" />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <FilterSelect
            param="status"
            label="Filter by status"
            defaultValue="unresolved"
            allLabel="All statuses"
            options={[
              { value: "unresolved", label: "Unresolved" },
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In Progress" },
              { value: "resolved", label: "Resolved" },
            ]}
          />
          <FilterSelect
            param="severity"
            label="Filter by severity"
            allLabel="All severities"
            options={BLOCKER_SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))}
          />
        </div>
        <ClearFiltersButton params={["q", "status", "severity"]} />
        <div className="lg:ml-auto">
          <NewBlockerButton context={context} size="sm" />
        </div>
      </div>
      <BlockersTable
        blockers={result.rows}
        context={context}
        emptyTitle={filtered ? "No blockers match these filters" : "No unresolved blockers"}
        emptyDescription={filtered ? "Try different filters or clear them." : "Nothing is blocking your onboardings right now."}
      />
      <Pagination page={result.page} pageCount={result.pageCount} total={result.total} pageSize={result.pageSize} noun="blockers" />
    </div>
  );
}
