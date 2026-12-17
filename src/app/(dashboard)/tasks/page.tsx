import type { Metadata } from "next";
import { listTasks } from "@/lib/services/tasks";
import { getFormContext } from "@/lib/services/form-context";
import { taskListQuerySchema } from "@/lib/validations/task";
import { param } from "@/lib/search-params";
import { CATEGORY_LABELS, PRIORITY_LABELS, TASK_CATEGORIES, TASK_PRIORITIES } from "@/lib/domain/tasks";
import { ClearFiltersButton, FilterSelect, SearchInput } from "@/components/shared/table-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { TasksTable } from "@/components/tasks/tasks-table";
import { NewTaskButton } from "@/components/tasks/new-task-button";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const raw = await searchParams;
  const query = taskListQuerySchema.parse({
    q: param(raw.q) ?? "",
    // No status param = the default "open" view; ?status=all shows everything.
    status: raw.status === undefined ? "open" : param(raw.status),
    priority: param(raw.priority) ?? "",
    category: param(raw.category) ?? "",
    due: param(raw.due) ?? "",
    page: param(raw.page),
  });
  const [result, context] = await Promise.all([listTasks(query), getFormContext()]);
  const filtered = Boolean(query.q || query.priority || query.category || query.due || query.status !== "open");

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
      <div className="flex flex-col gap-2 border-b p-3 xl:flex-row xl:items-center">
        <SearchInput placeholder="Search tasks…" />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <FilterSelect
            param="status"
            label="Filter by status"
            defaultValue="open"
            allLabel="All statuses"
            className="w-full sm:w-36"
            options={[
              { value: "open", label: "Open" },
              { value: "todo", label: "To Do" },
              { value: "in_progress", label: "In Progress" },
              { value: "completed", label: "Completed" },
            ]}
          />
          <FilterSelect
            param="priority"
            label="Filter by priority"
            allLabel="All priorities"
            className="w-full sm:w-36"
            options={TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          />
          <FilterSelect
            param="category"
            label="Filter by type"
            allLabel="All types"
            className="w-full sm:w-36"
            options={TASK_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
          />
          <FilterSelect
            param="due"
            label="Filter by due date"
            allLabel="Any due date"
            className="w-full sm:w-36"
            options={[
              { value: "overdue", label: "Overdue" },
              { value: "today", label: "Due today" },
              { value: "week", label: "Next 7 days" },
            ]}
          />
        </div>
        <ClearFiltersButton params={["q", "status", "priority", "category", "due"]} />
        <div className="flex gap-2 xl:ml-auto">
          <NewTaskButton context={context} category="follow_up" variant="outline" size="sm" />
          <NewTaskButton context={context} size="sm" />
        </div>
      </div>
      <TasksTable
        tasks={result.rows}
        context={context}
        emptyTitle={filtered ? "No tasks match these filters" : "No open tasks"}
        emptyDescription={
          filtered ? "Try different filters or clear them." : "You're all caught up. Create a task or schedule a follow-up."
        }
      />
      <Pagination page={result.page} pageCount={result.pageCount} total={result.total} pageSize={result.pageSize} noun="tasks" />
    </div>
  );
}
