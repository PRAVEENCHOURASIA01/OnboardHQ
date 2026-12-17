import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ClientListQuery } from "@/lib/validations/client";
import type { Activity, Blocker, ClientOption, ClientRow, Manager, Note, Paginated, Stage, Task } from "@/types/domain";
import { PAGE_SIZE, pageCount, pageRange, sanitizeSearch, unwrap } from "./shared";

export async function listClients(query: ClientListQuery): Promise<Paginated<ClientRow>> {
  const supabase = await createClient();
  const { from, to } = pageRange(query.page);
  let request = supabase.from("client_overview").select("*", { count: "exact" });

  const q = sanitizeSearch(query.q);
  if (q) request = request.or(`brand_name.ilike.%${q}%,contact_person.ilike.%${q}%`);
  if (query.status) request = request.eq("onboarding_status", query.status);
  if (query.manager === "unassigned") request = request.is("assigned_manager_id", null);
  else if (query.manager) request = request.eq("assigned_manager_id", query.manager);

  request = request
    .order(query.sort, { ascending: query.dir === "asc", nullsFirst: false })
    .order("id", { ascending: true })
    .range(from, to);

  const { data, error, count } = await request;
  const rows = unwrap({ data, error }, "clients") as unknown as ClientRow[];
  const total = count ?? 0;
  return { rows, total, page: query.page, pageSize: PAGE_SIZE, pageCount: pageCount(total) };
}

export async function getClient(id: string): Promise<ClientRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("client_overview").select("*").eq("id", id).maybeSingle();
  return unwrap({ data, error }, "client") as unknown as ClientRow | null;
}

export interface ClientDetail {
  client: ClientRow;
  stages: Stage[];
  tasks: Task[];
  blockers: Blocker[];
  notes: Note[];
  activity: Activity[];
}

/** Everything the client detail page needs, fetched in parallel. */
export async function getClientDetail(id: string): Promise<ClientDetail | null> {
  const supabase = await createClient();
  const [client, stages, tasks, blockers, notes, activity] = await Promise.all([
    supabase.from("client_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("onboarding_stages").select("*, manager:profiles(full_name)").eq("client_id", id).order("stage_order"),
    supabase
      .from("tasks")
      .select("*, client:clients(id, brand_name), manager:profiles(id, full_name)")
      .eq("client_id", id)
      .order("status", { ascending: false })
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("blockers")
      .select("*, client:clients(id, brand_name), manager:profiles(id, full_name)")
      .eq("client_id", id)
      .order("reported_at", { ascending: false }),
    supabase.from("internal_notes").select("*, author:profiles(full_name)").eq("client_id", id).order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("id, client_id, action_type, description, created_at, actor:profiles(full_name)")
      .eq("client_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const row = unwrap(client, "client");
  if (!row) return null;
  return {
    client: row as unknown as ClientRow,
    stages: unwrap(stages, "checklist") as unknown as Stage[],
    tasks: unwrap(tasks, "tasks") as unknown as Task[],
    blockers: unwrap(blockers, "blockers") as unknown as Blocker[],
    notes: unwrap(notes, "notes") as unknown as Note[],
    activity: unwrap(activity, "activity") as unknown as Activity[],
  };
}

export async function listManagers(): Promise<Manager[]> {
  const supabase = await createClient();
  const result = await supabase.from("profiles").select("id, full_name, email").order("full_name");
  return unwrap(result, "team members");
}

export async function listClientOptions(): Promise<ClientOption[]> {
  const supabase = await createClient();
  const result = await supabase.from("clients").select("id, brand_name").order("brand_name");
  return unwrap(result, "clients");
}
