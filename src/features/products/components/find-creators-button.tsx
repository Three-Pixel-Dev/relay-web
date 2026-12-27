import { Search } from "lucide-react"

import { Spin } from "@/components/common/spin"
import {
  useAffiliateCreatorsQuery,
  useFindMoreAffiliateCreatorsMutation,
} from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

interface FindCreatorsButtonProps {
  productId: string
}

/** Looks for more affiliate creators. Off while a search runs and once the list is full. */
export function FindCreatorsButton({ productId }: FindCreatorsButtonProps) {
  const showToast = useUiStore((state) => state.showToast)
  const { data } = useAffiliateCreatorsQuery(productId)
  const findMore = useFindMoreAffiliateCreatorsMutation(productId)
  const first = data?.pages[0]
  const finding = findMore.isPending || (first?.searching ?? false)
  const full = first?.full ?? false

  function find() {
    findMore.mutate(undefined, {
      onSuccess: () => showToast("Looking for more creators. This takes a few minutes."),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  return (
    <button
      type="button"
      className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md border border-border-strong px-2.5 text-[12px] font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      disabled={!first || finding || full}
      title={full && !finding ? "The list already has 20 creators" : undefined}
      onClick={find}
    >
      {finding ? <Spin /> : <Search className="size-3.5" aria-hidden />}
      <span aria-live="polite">{finding ? "Finding…" : full ? "List is full" : "Find more"}</span>
    </button>
  )
}
