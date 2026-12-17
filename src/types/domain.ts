import type { ClientStatus } from "@/lib/domain/status";
import type { TaskCategory, TaskPriority, TaskStatus } from "@/lib/domain/tasks";
import type { BlockerSeverity, BlockerStatus } from "@/lib/domain/blockers";

export interface Manager {
  id: string;
  full_name: string;
  email: string;
}

export interface ClientOption {
  id: string;
  brand_name: string;
}

export interface ClientRow {
  id: string;
  brand_name: string;
  contact_person: string;
  email: string;
  phone: string | null;
  website: string | null;
  business_type: string | null;
  assigned_manager_id: string | null;
  manager_name: string | null;
  onboarding_status: ClientStatus;
  start_date: string;
  target_completion_date: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  total_stages: number;
  completed_stages: number;
  progress: number;
  open_blockers: number;
}

export interface Stage {
  id: string;
  client_id: string;
  stage_name: string;
  description: string | null;
  stage_order: number;
  status: "pending" | "completed";
  completed_at: string | null;
  assigned_manager_id: string | null;
  manager: { full_name: string } | null;
}

export interface Task {
  id: string;
  client_id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  assigned_manager_id: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  client: { id: string; brand_name: string } | null;
  manager: { id: string; full_name: string } | null;
}

export interface Blocker {
  id: string;
  client_id: string;
  title: string;
  description: string | null;
  severity: BlockerSeverity;
  status: BlockerStatus;
  assigned_manager_id: string | null;
  reported_at: string;
  resolved_at: string | null;
  resolution_notes: string | null;
  client: { id: string; brand_name: string } | null;
  manager: { id: string; full_name: string } | null;
}

export interface Note {
  id: string;
  client_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
  author: { full_name: string } | null;
}

export interface Activity {
  id: string;
  client_id: string;
  action_type: string;
  description: string;
  created_at: string;
  actor: { full_name: string } | null;
  client?: { id: string; brand_name: string } | null;
}

export interface Paginated<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}
