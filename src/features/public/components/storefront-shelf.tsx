import type { RefObject } from "react"

import { Reveal } from "@/components/common/reveal"
import { StorefrontCard } from "@/features/public/components/storefront-card"
import { StorefrontFeature } from "@/features/public/components/storefront-feature"
import { cn } from "@/lib/utils"
import type { StorefrontItem } from "@/shared/services/public.service"

interface StorefrontShelfProps {
  items: StorefrontItem[]
  root: RefObject<Element | null>
}

/** Two products share the row; any other number opens with one across the full width. */
export function StorefrontShelf({ items, root }: StorefrontShelfProps) {
  const lead = items.length === 2 ? null : items[0]
  const rest = lead ? items.slice(1) : items
  const threeAcross = rest.length === 3 || rest.length > 4

  return (
    <div className="space-y-6">
      {lead ? (
        <Reveal root={root}>
          <StorefrontFeature item={lead} />
        </Reveal>
      ) : null}
      {rest.length ? (
        <div
          className={cn(
            "grid gap-6 sm:grid-cols-2",
            threeAcross && "lg:grid-cols-3"
          )}
        >
          {rest.map((item) => (
            <Reveal key={item.productId} root={root}>
              <StorefrontCard item={item} />
            </Reveal>
          ))}
        </div>
      ) : null}
    </div>
  )
}
