import { AffiliateCount } from "@/features/products/components/affiliate-count"
import { AffiliateLinkCell } from "@/features/products/components/affiliate-link-cell"
import { cn } from "@/lib/utils"
import type { AffiliateCreator } from "@/shared/types/relay"

/** Shared with the popup's header so the columns line up. */
export const affiliateColumns = "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_3.5rem_3rem]"

interface AffiliateCreatorRowProps {
  productId: string
  creator: AffiliateCreator
  /** Lays the row out as columns on wide screens; otherwise it takes two lines. */
  columns?: boolean
}

export function AffiliateCreatorRow({ productId, creator, columns = false }: AffiliateCreatorRowProps) {
  const profile = creator.url ? `https://${creator.url.replace(/^https?:\/\//, "")}` : null
  // Keeps some of the name beside a wide link cell.
  const nameClass = cn("min-w-[38%] truncate font-semibold text-foreground", columns && "md:min-w-0")
  const line = cn("flex min-w-0 items-center justify-between gap-3", columns && "md:contents")

  return (
    <li className={cn("grid gap-x-3 gap-y-1 py-2", columns && `md:items-center ${affiliateColumns}`)}>
      <div className={line}>
        {profile ? (
          <a
            href={profile}
            target="_blank"
            rel="noreferrer"
            className={cn(nameClass, "underline-offset-2 hover:underline")}
          >
            {creator.name}
          </a>
        ) : (
          <span className={nameClass}>{creator.name}</span>
        )}
        <div className={cn("[&>span]:justify-end", columns && "md:order-2 md:[&>span]:justify-start")}>
          <AffiliateLinkCell productId={productId} creator={creator} />
        </div>
      </div>
      <div className={line}>
        <span className={cn("truncate text-muted-foreground", columns && "md:order-1")} title={creator.email}>
          {creator.email}
        </span>
        <div className={cn("flex shrink-0 gap-2.5", columns && "md:contents")}>
          <AffiliateCount value={creator.clicks} noun="click" className={columns ? "md:order-3" : undefined} columns={columns} />
          <AffiliateCount value={creator.sales} noun="sale" className={columns ? "md:order-4" : undefined} columns={columns} />
        </div>
      </div>
    </li>
  )
}
