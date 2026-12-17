import type { ZodError } from "zod";

export type ActionResult<T = undefined> =
  { ok: true; data: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

export function fromZodError(error: ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
}

interface PostgrestLikeError {
  code?: string;
  message: string;
  details?: string | null;
}

/**
 * Turn a database error into a message that is safe and useful to show.
 * Business-rule violations raised by our own triggers (SQLSTATE 23514) carry
 * human-readable messages; anything unexpected is logged and genericised.
 */
export function fromDbError(error: PostgrestLikeError, fallback = "Something went wrong. Please try again."): ActionResult<never> {
  switch (error.code) {
    case "23514": // check_violation — includes workflow rules from triggers
      return fail(error.message.startsWith("new row") ? "The data did not pass validation." : error.message);
    case "23503": // foreign_key_violation
      return fail("A related record no longer exists. Refresh and try again.");
    case "23505": // unique_violation
      return fail("That record already exists.");
    case "42501": // insufficient_privilege (RLS)
      return fail("You do not have permission to do that.");
    case "PGRST116": // no rows
      return fail("Record not found. It may have been deleted.");
    default:
      console.error("[db]", error.code, error.message, error.details ?? "");
      return fail(fallback);
  }
}
