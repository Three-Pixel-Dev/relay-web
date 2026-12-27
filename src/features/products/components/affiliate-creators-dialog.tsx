import { useEffect, useRef, useState } from "react"

import { Spin } from "@/components/common/spin"
import {
  AffiliateCreatorRow,
  affiliateColumns,
} from "@/features/products/components/affiliate-creator-row"
import { fieldClass } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useAffiliateCreatorsQuery } from "@/shared/queries/product.query"
import { apiError } from "@/util/api-error"

const SEARCH_DELAY_MS = 300

interface AffiliateCreatorsDialogProps {
  productId: string
}

/** Every affiliate creator, with a search box. More load as the list is scrolled. */
export function AffiliateCreatorsDialog({ productId }: AffiliateCreatorsDialogProps) {
  const [text, setText] = useState("")
  const [query, setQuery] = useState("")
  const listRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } =
    useAffiliateCreatorsQuery(productId, query)
  const creators = data?.pages.flatMap((page) => page.items) ?? []

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text.trim()), SEARCH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [text])

  // Also runs after each page, so a page shorter than the list still brings the next one.
  useEffect(() => {
    const end = endRef.current
    if (!end || !hasNextPage || isFetchingNextPage || error) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage()
      },
      { root: listRef.current, rootMargin: "120px" }
    )
    observer.observe(end)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, error, creators.length])

  return (
    <div className="mt-3 text-[13px]">
      <input
        type="search"
        data-autofocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Search name or email"
        aria-label="Search creators by name or email"
        className={fieldClass}
      />
      <p className="mt-2 text-pretty text-muted-foreground">
        A link needs a Whop account, because Whop pays the commission. Get link asks Whop for the
        creator and adds them as your affiliate.
      </p>
      <div ref={listRef} className="mt-3 h-[min(50vh,420px)] overflow-y-auto overscroll-contain pr-2">
        <div
          aria-hidden
          className={cn(
            "sticky top-0 z-10 hidden gap-x-3 border-b border-border bg-card pb-1.5 text-[12px] font-semibold text-muted-foreground md:grid",
            affiliateColumns
          )}
        >
          <span>Name</span>
          <span>Email</span>
          <span>Affiliate link</span>
          <span className="text-right">Clicks</span>
          <span className="text-right">Sales</span>
        </div>
        <ul className="divide-y divide-border/70">
          {creators.map((creator) => (
            <AffiliateCreatorRow key={creator.id} productId={productId} creator={creator} columns />
          ))}
        </ul>
        {data && !creators.length ? (
          <p className="py-6 text-center text-muted-foreground">
            {query ? "No creator matches that search." : "No creators yet."}
          </p>
        ) : null}
        {error ? (
          <p className="py-4 text-center text-destructive" role="alert">
            {apiError(error).message}{" "}
            <button type="button" className="font-semibold underline" onClick={() => void refetch()}>
              Try again
            </button>
          </p>
        ) : null}
        {(!data && !error) || isFetchingNextPage ? (
          <p className="flex justify-center gap-2 py-4 text-muted-foreground" role="status">
            <Spin /> Loading creators
          </p>
        ) : null}
        <div ref={endRef} className="h-px" />
      </div>
    </div>
  )
}
