import { z } from "zod";
import { CLIENT_STATUSES } from "@/lib/domain/status";
import { dateString, optionalDate, optionalText, optionalUuid, requiredText, uuid } from "./common";

const PHONE_PATTERN = /^\+?[\d\s().-]{7,20}$/;

export const phoneSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || (PHONE_PATTERN.test(v) && (v.match(/\d/g)?.length ?? 0) >= 7), {
    message: "Enter a valid phone number, e.g. +91 98200 11201",
  });

export const websiteSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" || /^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => v === "" || z.url().safeParse(v).success, { message: "Enter a valid website, e.g. brand.com" });

export const clientFormSchema = z
  .object({
    brand_name: requiredText(120, "Brand name"),
    contact_person: requiredText(120, "Contact person"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email({ message: "Enter a valid email address" })),
    phone: phoneSchema,
    website: websiteSchema,
    business_type: optionalText(80, "Business type"),
    assigned_manager_id: optionalUuid,
    start_date: dateString,
    target_completion_date: optionalDate,
    notes: optionalText(2000, "Notes"),
  })
  .refine((v) => !v.target_completion_date || v.target_completion_date >= v.start_date, {
    message: "Target date cannot be before the start date",
    path: ["target_completion_date"],
  });

export type ClientFormInput = z.input<typeof clientFormSchema>;
export type ClientFormValues = z.output<typeof clientFormSchema>;

export const clientStatusChangeSchema = z.object({
  client_id: uuid,
  status: z.enum(CLIENT_STATUSES),
});

export const stageUpdateSchema = z.object({
  stage_id: uuid,
  completed: z.boolean(),
});

export const clientListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.union([z.enum(CLIENT_STATUSES), z.literal("")]).catch(""),
  manager: z.union([uuid, z.literal("unassigned"), z.literal("")]).catch(""),
  sort: z.enum(["updated_at", "start_date", "target_completion_date", "brand_name"]).catch("updated_at"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type ClientListQuery = z.output<typeof clientListQuerySchema>;
