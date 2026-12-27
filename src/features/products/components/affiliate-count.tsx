import { cn } from "@/lib/utils"

interface AffiliateCountProps {
  value: number
  noun: string
  className?: string
  /** The column heading already names the number on wide screens. */
  columns: boolean
}

/** A number with its noun, such as "3 clicks". */
export function AffiliateCount({ value, noun, className, columns }: AffiliateCountProps) {
  return (
    <span className={cn("text-right tabular-nums text-foreground", className)}>
      {value}
      <span className={cn("text-muted-foreground", columns && "md:sr-only")}>
        {value === 1 ? ` ${noun}` : ` ${noun}s`}
      </span>
    </span>
  )
}
