import "server-only";

export const PAGE_SIZE = 10;

export function pageRange(page: number, pageSize = PAGE_SIZE) {
  const from = (page - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

export function pageCount(total: number, pageSize = PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * Make free text safe to embed in a PostgREST `or=(…)` filter: strip the
 * characters that have meaning in that syntax and the LIKE wildcards.
 */
export function sanitizeSearch(q: string) {
  return q
    .replace(/[,()*%_\\:"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Throw on unexpected read errors; error.tsx boundaries render them. */
export function unwrap<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) {
    console.error(`[db] failed to load ${what}:`, result.error.message);
    throw new Error(`Could not load ${what}.`);
  }
  return result.data as T;
}
