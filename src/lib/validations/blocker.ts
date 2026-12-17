import { z } from "zod";
import { BLOCKER_SEVERITIES, BLOCKER_STATUSES } from "@/lib/domain/blockers";
import { optionalText, optionalUuid, requiredText, uuid } from "./common";

export const blockerFormSchema = z.object({
  title: requiredText(200, "Title"),
  description: optionalText(2000, "Description"),
  client_id: uuid.or(z.literal("")).refine((v) => v !== "", "Select a client"),
  severity: z.enum(BLOCKER_SEVERITIES),
  status: z.enum(["open", "in_progress"]),
  assigned_manager_id: optionalUuid,
});
export type BlockerFormInput = z.input<typeof blockerFormSchema>;
export type BlockerFormValues = z.output<typeof blockerFormSchema>;

export const resolveBlockerSchema = z.object({
  blocker_id: uuid,
  resolution_notes: requiredText(2000, "Resolution notes"),
});
export type ResolveBlockerValues = z.output<typeof resolveBlockerSchema>;

export const blockerStatusSchema = z.object({
  blocker_id: uuid,
  status: z.enum(["open", "in_progress"]),
});

export const blockerListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.union([z.enum(BLOCKER_STATUSES), z.literal("unresolved"), z.literal("")]).catch("unresolved"),
  severity: z.union([z.enum(BLOCKER_SEVERITIES), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type BlockerListQuery = z.output<typeof blockerListQuerySchema>;
