import type { OutreachTemplate, Partner, ScoutResult } from "@/shared/types/relay"

type CreatorLike = Pick<Partner, "name" | "niche" | "email" | "handle"> | ScoutResult

/** Real first name when known; otherwise "there" (never email local-part or handle). */
export function greetingFirstName(creator: CreatorLike | undefined): string {
  if (!creator?.name?.trim()) return "there"
  const trimmed = creator.name.trim()
  const first = trimmed.split(/\s+/)[0] ?? "there"

  const emailLocal = creator.email?.includes("@")
    ? creator.email.slice(0, creator.email.indexOf("@"))
    : ""
  if (emailLocal && (first.toLowerCase() === emailLocal.toLowerCase() || trimmed.toLowerCase() === emailLocal.toLowerCase())) {
    return "there"
  }

  const bare = (creator.handle || "").trim().replace(/^@/, "")
  if (
    bare &&
    (first.toLowerCase() === bare.toLowerCase() ||
      trimmed.toLowerCase() === bare.toLowerCase() ||
      trimmed.toLowerCase() === `@${bare}`.toLowerCase())
  ) {
    return "there"
  }

  return first
}

export function fillMessage(
  template: string,
  creator: Partner | ScoutResult | undefined,
  outreach: OutreachTemplate,
  yourName?: string
) {
  const first = greetingFirstName(creator)
  const niche = creator?.niche || "your niche"
  const sender = yourName?.trim() || "You"
  let text = template
  if (first === "there") {
    text = text
      .replaceAll("{{first_name}}, ", "")
      .replaceAll(", {{first_name}}.", ".")
      .replaceAll("Hi {{first_name}}", "Hi there")
      .replaceAll("{{first_name}}", "there")
  } else {
    text = text.replaceAll("{{first_name}}", first)
  }
  return text
    .replaceAll("{{niche}} ", creator && !creator.niche ? "" : `${niche.toLowerCase()} `)
    .replaceAll("{{niche}}", niche.toLowerCase())
    .replaceAll("{{split}}", `${outreach.split}/${100 - outreach.split}`)
    .replaceAll("{{your_name}}", sender)
}
