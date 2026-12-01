export function sanitizeMarkdown(input: string): string {
  if (!input) return ""
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\$+(?=_{3,})/g, "")
    .replace(/\*\*([^\n*]+?:)\*\*([^\s*.,;:!?)\]])/g, "**$1** $2")
}

export function stripMarkdown(input: string): string {
  if (!input) return ""
  return sanitizeMarkdown(input)
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?|```/g, ""))
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*_]{3,}\s*$/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\*\*|==|`/g, "")
    .replace(/__([^_\n]+?)__/g, "$1")
    .replace(/\|/g, " ")
    .replace(/[\u2500-\u257F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

