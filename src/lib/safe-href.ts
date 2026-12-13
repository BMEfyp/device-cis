/** Same-site path or http(s) URL. Rejects javascript:, data:, and protocol-relative links. */
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (/%2f|%5c/i.test(v)) return null;
  if (
    v.startsWith("/") &&
    !v.startsWith("//") &&
    !v.includes("\\") &&
    !v.includes(":")
  ) {
    return v;
  }
  try {
    const url = new URL(v);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return null;
  }
  return null;
}

export function safeNext(path: string): string {
  const href = safeHref(path);
  if (href && href.startsWith("/") && !href.startsWith("//")) return href;
  return "/";
}
