import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, todayISO } from "@/lib/dates";
import type { TaskListQuery } from "@/lib/validations/task";
import type { Paginated, Task } from "@/types/domain";
import { PAGE_SIZE, pageCount, pageRange, sanitizeSearch, unwrap } from "./shared";

const TASK_SELECT = "*, client:clients(id, brand_name), manager:profiles(id, full_name)";

export async function listTasks(query: TaskListQuery): Promise<Paginated<Task>> {
  const supabase = await createClient();
  const today = todayISO();
  const { from, to } = pageRange(query.page);
  let request = supabase.from("tasks").select(TASK_SELECT, { count: "exact" });

  const q = sanitizeSearch(query.q);
  if (q) request = request.ilike("title", `%${q}%`);
  if (query.status === "open") request = request.neq("status", "completed");
  else if (query.status) request = request.eq("status", query.status);
  if (query.priority) request = request.eq("priority", query.priority);
  if (query.category) request = request.eq("category", query.category);
  if (query.due === "overdue") request = request.neq("status", "completed").lt("due_date", today);
  else if (query.due === "today") request = request.eq("due_date", today);
  else if (query.due === "week") request = request.gte("due_date", today).lte("due_date", addDaysISO(7));

  const { data, error, count } = await request
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  const rows = unwrap({ data, error }, "tasks") as unknown as Task[];
  const total = count ?? 0;
  return { rows, total, page: query.page, pageSize: PAGE_SIZE, pageCount: pageCount(total) };
}

export async function countOverdueTasks(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .neq("status", "completed")
    .lt("due_date", todayISO());
  unwrap({ data: count, error }, "overdue tasks");
  return count ?? 0;
}
