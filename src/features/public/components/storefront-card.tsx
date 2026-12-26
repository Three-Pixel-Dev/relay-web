import { ArrowRight } from "lucide-react"

import { StorefrontCover } from "@/features/public/components/storefront-cover"
import type { StorefrontItem } from "@/shared/services/public.service"

interface StorefrontCardProps {
  item: StorefrontItem
}

export function StorefrontCard({ item }: StorefrontCardProps) {
  return (
    <a
      href={item.link}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-colors duration-300 hover:border-border-strong active:translate-y-px"
    >
      <div className="px-6 pt-4 pb-8">
        <StorefrontCover item={item} className="mx-auto max-w-56" />
      </div>
      <h2 className="line-clamp-3 text-xl text-balance break-words">
        {item.title}
      </h2>
      <p className="mt-2 text-sm font-medium text-muted-foreground">
        by {item.author}
      </p>
      {item.preview ? (
        <p className="mt-3 line-clamp-3 text-sm text-pretty text-muted-foreground">
          {item.preview}
        </p>
      ) : null}
      <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold">
        See what’s inside
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:translate-x-1"
        />
      </span>
    </a>
  )
}
