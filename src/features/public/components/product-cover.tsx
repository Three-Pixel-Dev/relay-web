import { useState } from "react"

import { cn } from "@/lib/utils"
import type { StorefrontItem } from "@/shared/services/public.service"

interface ProductCoverProps {
  item: Pick<StorefrontItem, "title" | "author" | "coverUrl">
  className?: string
}

/** The product's own cover, or its title set as one when there is no image. */
export function ProductCover({ item, className }: ProductCoverProps) {
  const [failed, setFailed] = useState(false)
  const frame = cn(
    "aspect-[3/4] w-full overflow-hidden rounded-sm shadow-xl ring-1 ring-border-strong",
    "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:-translate-y-2",
    className
  )

  if (item.coverUrl && !failed) {
    return (
      <div className={cn(frame, "bg-secondary")}>
        <img
          src={item.coverUrl}
          alt={`Cover of ${item.title}`}
          className="block size-full object-cover"
          onError={() => setFailed(true)}
        />
      </div>
    )
  }

  return (
    <div
      aria-hidden
      className={cn(
        frame,
        "flex flex-col justify-between gap-4 bg-primary p-6 text-primary-foreground"
      )}
    >
      <span className="line-clamp-6 font-heading text-2xl tracking-[-0.02em] text-balance break-words">
        {item.title}
      </span>
      <span className="truncate text-sm font-medium opacity-70">
        {item.author}
      </span>
    </div>
  )
}
