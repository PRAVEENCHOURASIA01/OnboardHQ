import { z } from "zod";

export const uuid = z.uuid({ message: "Invalid id" });

/** Optional text field from a form: trimmed, "" means "not provided". */
export const optionalText = (max: number, label = "This field") =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer`);

export const requiredText = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

/** `YYYY-MM-DD` date string that is a real calendar date. */
export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
  .refine((v) => {
    const [y, m, d] = v.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, "Enter a valid date");

export const optionalDate = z.union([z.literal(""), dateString]);

/** Optional manager selection: "" means unassigned. */
export const optionalUuid = z.union([z.literal(""), uuid]);

export const emptyToNull = <T extends string>(v: T | undefined | null): T | null =>
  v === undefined || v === null || v.trim() === "" ? null : v;
