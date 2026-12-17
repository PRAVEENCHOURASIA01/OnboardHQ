import { z } from "zod";
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from "@/lib/domain/tasks";
import { optionalDate, optionalText, optionalUuid, requiredText, uuid } from "./common";

export const taskFormSchema = z
  .object({
    title: requiredText(200, "Title"),
    description: optionalText(2000, "Description"),
    client_id: uuid.or(z.literal("")).refine((v) => v !== "", "Select a client"),
    category: z.enum(TASK_CATEGORIES),
    priority: z.enum(TASK_PRIORITIES),
    status: z.enum(TASK_STATUSES),
    assigned_manager_id: optionalUuid,
    due_date: optionalDate,
  })
  .refine((v) => v.category !== "follow_up" || v.due_date !== "", {
    message: "Follow-ups need a due date",
    path: ["due_date"],
  })
  .refine((v) => v.category !== "follow_up" || v.assigned_manager_id !== "", {
    message: "Follow-ups need an assigned manager",
    path: ["assigned_manager_id"],
  });

export type TaskFormInput = z.input<typeof taskFormSchema>;
export type TaskFormValues = z.output<typeof taskFormSchema>;

export const taskStatusSchema = z.object({ task_id: uuid, status: z.enum(TASK_STATUSES) });

export const taskListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.union([z.enum(TASK_STATUSES), z.literal("open"), z.literal("")]).catch("open"),
  priority: z.union([z.enum(TASK_PRIORITIES), z.literal("")]).catch(""),
  category: z.union([z.enum(TASK_CATEGORIES), z.literal("")]).catch(""),
  due: z.enum(["", "overdue", "today", "week"]).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type TaskListQuery = z.output<typeof taskListQuerySchema>;
