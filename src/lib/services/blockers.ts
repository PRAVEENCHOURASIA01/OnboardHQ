import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { BlockerListQuery } from "@/lib/validations/blocker";
import type { Blocker, Paginated } from "@/types/domain";
import { PAGE_SIZE, pageCount, pageRange, sanitizeSearch, unwrap } from "./shared";

export async function listBlockers(query: BlockerListQuery): Promise<Paginated<Blocker>> {
  const supabase = await createClient();
  const { from, to } = pageRange(query.page);
  let request = supabase.from("blockers").select("*, client:clients(id, brand_name), manager:profiles(id, full_name)", { count: "exact" });

  const q = sanitizeSearch(query.q);
  if (q) request = request.ilike("title", `%${q}%`);
  if (query.status === "unresolved") request = request.neq("status", "resolved");
  else if (query.status) request = request.eq("status", query.status);
  if (query.severity) request = request.eq("severity", query.severity);

  const { data, error, count } = await request.order("reported_at", { ascending: false }).range(from, to);
  const rows = unwrap({ data, error }, "blockers") as unknown as Blocker[];
  const total = count ?? 0;
  return { rows, total, page: query.page, pageSize: PAGE_SIZE, pageCount: pageCount(total) };
}
