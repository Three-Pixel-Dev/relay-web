/** IANA zone and wall-clock ISO-8601 datetime with numeric offset, at this moment. */
export function browserSubmitClock(now = new Date()): { timezone: string; localDateTime: string } {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  return { timezone, localDateTime: isoInTimeZone(now, timezone) }
}

function isoInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00"
  const year = pick("year")
  const month = pick("month")
  const day = pick("day")
  let hour = pick("hour")
  if (hour === "24") hour = "00"
  const minute = pick("minute")
  const second = pick("second")
  const ms = String(date.getMilliseconds()).padStart(3, "0")
  const wallAsUtc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
    date.getMilliseconds(),
  )
  const offsetMinutes = Math.round((wallAsUtc - date.getTime()) / 60000)
  const sign = offsetMinutes >= 0 ? "+" : "-"
  const abs = Math.abs(offsetMinutes)
  const offH = String(Math.floor(abs / 60)).padStart(2, "0")
  const offM = String(abs % 60).padStart(2, "0")
  return `${year}-${month}-${day}T${hour}:${minute}:${second}.${ms}${sign}${offH}:${offM}`
}
