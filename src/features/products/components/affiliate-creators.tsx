import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { AddAffiliateCreatorsForm } from "@/features/products/components/add-affiliate-creators-form"
import { AddCreatorsButton } from "@/features/products/components/add-creators-button"
import { AffiliateCreatorRow } from "@/features/products/components/affiliate-creator-row"
import { AffiliateCreatorsDialog } from "@/features/products/components/affiliate-creators-dialog"
import { FindCreatorsButton } from "@/features/products/components/find-creators-button"
import { protoBtn } from "@/lib/proto"
import { productKeys, useAffiliateCreatorsQuery } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"

const SHOWN = 3

interface AffiliateCreatorsProps {
  productId: string
}

/** The first creators on the Affiliates card; the rest open in a popup. */
export function AffiliateCreators({ productId }: AffiliateCreatorsProps) {
  const queryClient = useQueryClient()
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const { data, isError, refetch } = useAffiliateCreatorsQuery(productId)
  const first = data?.pages[0]
  const searching = first?.searching ?? false
  const wasSearching = useRef(false)

  // The card's note changes when the search ends.
  useEffect(() => {
    if (wasSearching.current && !searching) {
      void queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) })
    }
    wasSearching.current = searching
  }, [searching, productId, queryClient])

  if (isError && !first) {
    return (
      <p className="mt-2 text-[12px] text-muted-foreground" role="alert">
        Could not load the creators.{" "}
        <button type="button" className="font-semibold text-foreground underline" onClick={() => void refetch()}>
          Try again
        </button>
      </p>
    )
  }
  if (!first) return null

  const heading = first.total
    ? `${first.total} creator${first.total === 1 ? "" : "s"} in your niche`
    : searching
      ? "Looking for creators"
      : "No creators yet"

  function openAdd(onDone: () => void) {
    openModal({
      title: "Add your own list",
      body: <AddAffiliateCreatorsForm productId={productId} onDone={onDone} />,
    })
  }

  function openAll() {
    openModal({
      title: "Affiliate creators",
      wide: true,
      headerAction: (
        <div className="flex shrink-0 gap-2">
          <AddCreatorsButton onClick={() => openAdd(openAll)} />
          <FindCreatorsButton productId={productId} />
        </div>
      ),
      body: <AffiliateCreatorsDialog productId={productId} />,
    })
  }

  return (
    <section
      aria-label="Affiliate creators"
      className="mt-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 text-[12px]"
    >
      <div className="flex items-center justify-between gap-2">
        <b className="text-foreground">{heading}</b>
        <FindCreatorsButton productId={productId} />
      </div>
      <ul className="divide-y divide-border/70">
        {first.items.slice(0, SHOWN).map((creator) => (
          <AffiliateCreatorRow key={creator.id} productId={productId} creator={creator} />
        ))}
      </ul>
      <button
        type="button"
        className={protoBtn({ variant: "soft", className: "mt-1.5 w-full py-2 text-[12.5px]" })}
        onClick={() => (first.total > SHOWN ? openAll() : openAdd(closeModal))}
      >
        {first.total > SHOWN ? "See more" : "Add my own list"}
      </button>
    </section>
  )
}
