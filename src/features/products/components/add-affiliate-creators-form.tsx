import { CreatorListForm } from "@/components/common/creator-list-form"
import type { CreatorEntry, KnownCreator } from "@/lib/creator-list"
import { useAddAffiliateCreatorsMutation } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

/** Only part of the list is loaded here, so the server leaves out who is in it already. */
const NOBODY: KnownCreator[] = []

interface AddAffiliateCreatorsFormProps {
  productId: string
  onDone: () => void
}

/** Adds creators the seller already knows to the affiliate list. */
export function AddAffiliateCreatorsForm({ productId, onDone }: AddAffiliateCreatorsFormProps) {
  const addCreators = useAddAffiliateCreatorsMutation(productId)
  const showToast = useUiStore((state) => state.showToast)

  function save(creators: CreatorEntry[]) {
    addCreators.mutate(creators, {
      onSuccess: ({ added, skipped }) => {
        const already = skipped ? `${skipped} already in your list.` : ""
        if (!added) {
          showToast(`Nobody new to add. ${already}`)
          return
        }
        showToast(`${added} creator${added === 1 ? "" : "s"} added to your list. ${already}`.trim())
        onDone()
      },
      onError: (error) => showToast(apiError(error).message),
    })
  }

  return (
    <CreatorListForm
      known={NOBODY}
      intro="Creators you already know. Only the email is required. After you add them, press Get link and send each one their link."
      saving={addCreators.isPending}
      onSave={save}
      onCancel={onDone}
    />
  )
}
