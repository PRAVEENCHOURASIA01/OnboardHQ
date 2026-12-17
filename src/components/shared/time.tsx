"use client";

import { useSyncExternalStore } from "react";
import { formatDate, formatRelative } from "@/lib/dates";

const subscribe = () => () => {};
/** false during SSR and hydration, true afterwards — without a setState-in-effect. */
function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Timestamps depend on the viewer's clock and timezone, which the server
 * cannot know. Render a stable UTC date on the server, then the local value
 * once hydrated, so server and client HTML always match.
 */
export function TimeAgo({ value, className }: { value: string; className?: string }) {
  const hydrated = useHydrated();
  return (
    <time dateTime={value} className={className} title={hydrated ? formatDate(value, "d MMM yyyy, HH:mm") : undefined}>
      {hydrated ? formatRelative(value) : formatDate(value.slice(0, 10))}
    </time>
  );
}

export function LocalDate({ value, pattern = "d MMM yyyy" }: { value: string; pattern?: string }) {
  const hydrated = useHydrated();
  return <time dateTime={value}>{hydrated ? formatDate(value, pattern) : formatDate(value.slice(0, 10), pattern)}</time>;
}
