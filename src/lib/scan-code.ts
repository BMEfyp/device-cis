/** Normalize a scanned / typed value before CIS lookup. */
export function normalizeScanCode(raw: string): string {
  const value = raw.trim().replace(/^\uFEFF/, "");
  if (!value) return "";

  // If a full URL was encoded in the QR, pull out ?code= or last path segment.
  try {
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      const fromQuery = url.searchParams.get("code");
      if (fromQuery?.trim()) return fromQuery.trim();
      const parts = url.pathname.split("/").filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return decodeURIComponent(last).trim();
    }
  } catch {
    /* keep original */
  }

  return value;
}
