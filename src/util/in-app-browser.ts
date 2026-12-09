const IN_APP_BROWSER_RE = /\b(FBAN|FBAV|Instagram|TikTok|musical_ly|Line)\b|;\s*wv\)|\bwv\b/i

export function isInAppBrowser(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "")
  return IN_APP_BROWSER_RE.test(ua)
}
