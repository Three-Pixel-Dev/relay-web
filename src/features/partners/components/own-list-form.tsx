import { CreatorListForm } from "@/components/common/creator-list-form"
import { toListText, type CreatorEntry } from "@/lib/creator-list"
import { useAddOwnListMutation } from "@/shared/queries/partners.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { Partner } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

interface OwnListFormProps {
  partners: Partner[]
  onDone: () => void
}

export function OwnListForm({ partners, onDone }: OwnListFormProps) {
  const addOwnList = useAddOwnListMutation()
  const showToast = useUiStore((s) => s.showToast)

  function save(creators: CreatorEntry[]) {
    addOwnList.mutate(toListText(creators), {
      onSuccess: (saved) => {
        const added = Math.max(0, saved.length - partners.length)
        showToast(
          added ? `${added} creator${added === 1 ? "" : "s"} added to your list.` : "Nobody new was added."
        )
        onDone()
      },
      onError: (err) => showToast(apiError(err).message),
    })
  }

  return (
    <CreatorListForm
      known={partners}
      intro="Creators or contacts you already know. Only the email is required; add a name so the message can greet them."
      saving={addOwnList.isPending}
      onSave={save}
      onCancel={onDone}
    />
  )
}
