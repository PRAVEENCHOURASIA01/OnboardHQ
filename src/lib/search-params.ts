/** First value of a Next.js search param; "all" (explicit "no filter") becomes "". */
export function param(v: string | string[] | undefined, { allAsEmpty = true } = {}): string | undefined {
  const value = Array.isArray(v) ? v[0] : v;
  if (allAsEmpty && value === "all") return "";
  return value;
}
