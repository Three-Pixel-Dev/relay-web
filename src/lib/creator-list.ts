import { z } from "zod"

export interface CreatorEntry {
  name: string
  email: string
  link: string
}

/** Someone already saved, matched by email. */
export interface KnownCreator {
  email: string
}

export const EMPTY_CREATOR: CreatorEntry = { name: "", email: "", link: "" }

/** More rows than this make the form slow; the rest can be uploaded after. */
export const MAX_IMPORT = 200

const EMAIL = /^[^\s,;<>"]+@[^\s,;<>"]+\.[^\s,;<>"]+$/
const CHANNEL = /(instagram\.com|youtube\.com|youtu\.be)\/\S+/i

export const isBlank = (entry: CreatorEntry) =>
  !entry.name.trim() && !entry.email.trim() && !entry.link.trim()

const emailKey = (email: string) => email.trim().toLowerCase()

export function creatorListSchema(known: KnownCreator[]) {
  const saved = new Set(known.map((creator) => emailKey(creator.email)))

  return z
    .object({
      creators: z.array(z.object({ name: z.string(), email: z.string(), link: z.string() })),
    })
    .superRefine(({ creators }, ctx) => {
      const seen = new Set<string>()
      const nothingFilled = creators.every(isBlank)
      creators.forEach((entry, index) => {
        if (isBlank(entry) && !(nothingFilled && index === 0)) return
        const problem = (field: keyof CreatorEntry, message: string) =>
          ctx.addIssue({ code: "custom", path: ["creators", index, field], message })

        const email = emailKey(entry.email)
        if (!email) problem("email", "Enter an email")
        else if (!EMAIL.test(email)) problem("email", "Check this email, for example sara@example.com")
        else if (saved.has(email)) problem("email", "Already in your list")
        else if (seen.has(email)) problem("email", "You entered this email twice")
        seen.add(email)

        if (entry.link.trim() && !CHANNEL.test(entry.link)) {
          problem("link", "Use a YouTube or Instagram link")
        }
      })
    })
}

export type CreatorListValues = z.infer<ReturnType<typeof creatorListSchema>>

/** Splits a line at commas, semicolons or tabs, keeping quoted text together. */
function splitLine(line: string): string[] {
  const parts = line.match(/"(?:[^"]|"")*"|[^,;\t]+/g) ?? []
  return parts.map((part) => part.trim().replace(/^"|"$/g, "").replaceAll('""', '"').trim()).filter(Boolean)
}

/** Reads creators from a CSV or pasted lines, in any column order. A line needs an email. */
export function readCreators(text: string) {
  const lines = text.split(/\r?\n/).filter((line) => line.replace(/[\s,;]/g, ""))
  const entries: CreatorEntry[] = []
  let withoutEmail = 0
  lines.forEach((line, index) => {
    const parts = splitLine(line)
    const email = parts.find((part) => EMAIL.test(part))
    if (!email) {
      // The first line is usually the column names.
      if (index > 0) withoutEmail += 1
      return
    }
    const link = parts.find((part) => CHANNEL.test(part)) ?? ""
    const name = parts.find((part) => part !== email && part !== link) ?? ""
    entries.push({ name, email, link })
  })
  return { entries, withoutEmail }
}

/** Leaves out creators who are already in the form or in the saved list. */
export function onlyNew(entries: CreatorEntry[], current: CreatorEntry[], saved: KnownCreator[]) {
  const known = new Set([...current, ...saved].map((item) => emailKey(item.email)))
  return entries.filter((entry) => {
    const key = emailKey(entry.email)
    if (known.has(key)) return false
    known.add(key)
    return true
  })
}

/** The line format the server reads. */
export function toListText(entries: CreatorEntry[]) {
  const clean = (value: string) => value.replace(/[\s,]+/g, " ").trim()
  return entries
    .filter((entry) => !isBlank(entry))
    .map((entry) => [entry.email, entry.link, entry.name].map(clean).filter(Boolean).join(", "))
    .join("\n")
}
