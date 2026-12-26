import { ArrowRight } from "lucide-react"

import { StorefrontCover } from "@/features/public/components/storefront-cover"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import type { StorefrontItem } from "@/shared/services/public.service"

interface StorefrontFeatureProps {
  item: StorefrontItem
}

/** One product across the full width of the shelf. */
export function StorefrontFeature({ item }: StorefrontFeatureProps) {
  return (
    <a
      href={item.link}
      className="group grid items-center gap-8 rounded-2xl border border-border bg-card p-6 transition-colors duration-300 hover:border-border-strong sm:p-10 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-16 lg:p-12"
    >
      <StorefrontCover item={item} className="mx-auto max-w-60 md:max-w-none" />
      <div className="min-w-0">
        <h2 className="text-2xl text-balance break-words sm:text-3xl lg:text-4xl">
          {item.title}
        </h2>
        <p className="mt-3 text-base font-medium text-muted-foreground">
          by {item.author}
        </p>
        {item.preview ? (
          <p className="mt-6 max-w-[56ch] text-base text-pretty text-muted-foreground">
            {item.preview}
          </p>
        ) : null}
        <span
          className={cn(
            protoBtn({ size: "big" }),
            "mt-8 duration-300 group-hover:bg-primary/85 group-active:translate-y-px"
          )}
        >
          See what’s inside
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:translate-x-1"
          />
        </span>
      </div>
    </a>
  )
}
