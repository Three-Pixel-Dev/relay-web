export function money(value: number) {
  const amount = Number(value || 0)
  return `$${amount.toFixed(amount % 1 ? 2 : 0)}`
}

/** Customer paid (gross) and the payout Whop recorded after its fees (net). */
export function saleMoneyLabel(gross: number, net?: number | null, sales = 1) {
  const grossText = `Gross ${money(gross)}`
  if (sales <= 0) return `${grossText} · Net ${money(0)}`
  if (net == null || Number.isNaN(net)) return `${grossText} · Net —`
  return `${grossText} · Net ${money(net)}`
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

const BANGKOK_DATE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** Asia/Bangkok calendar date, e.g. "30 Jun 2027". Independent of the viewer's timezone. */
export function formatBangkokDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const parts = BANGKOK_DATE.formatToParts(date)
  const day = parts.find((part) => part.type === "day")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const year = parts.find((part) => part.type === "year")?.value
  if (!day || !month || !year) return value
  return `${day} ${month} ${year}`
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
}

export function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const sameYear = date.getFullYear() === new Date().getFullYear()
  const datePart = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  })
  const timePart = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  return `${datePart}, ${timePart}`
}

export function pagesCount(words: number, sections: number) {
  return Math.max(3, Math.round(words / 250) + sections + 2)
}

export function productPages(
  product?: {
    pageCount?: number | null
    words?: number | null
    structure?: { words?: number | null }[] | null
  } | null
) {
  if (!product) return 0
  if (product.pageCount && product.pageCount > 0) {
    return product.pageCount
  }
  const sections = product.structure ?? []
  const totalWords =
    product.words && product.words > 0
      ? product.words
      : sections.reduce((sum, s) => sum + (s.words || 0), 0)
  if (totalWords === 0 && sections.length === 0) return 0
  return pagesCount(totalWords, sections.length)
}

export function pagesLabel(
  product?: {
    pageCount?: number | null
    pageCountA4?: number | null
    words?: number | null
    structure?: { words?: number | null }[] | null
  } | null
) {
  if (!product) return ""
  if (product.pageCount && product.pageCount > 0) {
    if (
      product.pageCountA4 &&
      product.pageCountA4 > 0 &&
      product.pageCountA4 !== product.pageCount
    ) {
      return `${pluralize(product.pageCount, "page")} (US Letter) · ${pluralize(product.pageCountA4, "page")} (A4)`
    }
    return pluralize(product.pageCount, "page")
  }
  const est = productPages(product)
  return est > 0 ? `~${pluralize(est, "page")}` : ""
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  const n = Number(count) || 0
  return `${n.toLocaleString()} ${n === 1 ? singular : plural}`
}

export function productName(
  product?: {
    name?: string | null
    brand?: { title?: string | null } | null
    input?: string | null
    profile?: { niche?: string | null } | null
    pocket?: { niche?: string | null } | null
  } | null
) {
  if (!product) return "Untitled product"
  return (
    product.brand?.title?.trim() ||
    product.name?.trim() ||
    product.profile?.niche?.trim() ||
    product.pocket?.niche?.trim() ||
    "Untitled product"
  )
}
