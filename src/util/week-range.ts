const DAY_MS = 86_400_000

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  timeZone: "UTC",
})

/** "2026-W52" (ISO week, UTC) as "December 21 to December 27"; null when it is not a week key. */
export function weekRangeLabel(weekKey: string): string | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey)
  if (!match) return null
  // January 4 is always in ISO week 1.
  const january4 = Date.UTC(Number(match[1]), 0, 4)
  const isoDay = new Date(january4).getUTCDay() || 7
  const monday =
    january4 - (isoDay - 1) * DAY_MS + (Number(match[2]) - 1) * 7 * DAY_MS
  return `${dayFormat.format(monday)} to ${dayFormat.format(monday + 6 * DAY_MS)}`
}
