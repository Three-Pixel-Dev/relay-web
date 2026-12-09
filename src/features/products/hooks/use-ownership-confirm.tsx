import { useCallback } from "react"

import { protoBtn } from "@/lib/proto"
import { useUiStore } from "@/shared/stores/ui.store"
import type { SourceItem } from "@/shared/types/relay"

export function useOwnershipConfirm() {
  const openModal = useUiStore((s) => s.openModal)
  const closeModal = useUiStore((s) => s.closeModal)

  return useCallback(
    (sources: SourceItem[], forElse: boolean | undefined, onConfirm: () => void) => {
      const socialSources = sources.filter(
        (s) => s.kind === "youtube" || s.kind === "instagram"
      )
      if (!forElse && socialSources.length > 0) {
        openModal({
          title: "Is this your account?",
          body: (
            <p className="text-muted-foreground">
              You're building from {socialSources.map((s) => s.name).join(" and ")}. If this is
              someone else's account, their name will appear as the author while it runs from your
              workspace — confirm this is yours or that you have their permission to use this
              content. Building for a client or creator? Use Agency mode instead.
            </p>
          ),
          actions: (
            <>
              <button
                type="button"
                className={protoBtn({ variant: "ghost" })}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button
                type="button"
                className={protoBtn({ variant: "soft" })}
                onClick={() => {
                  closeModal()
                  onConfirm()
                }}
              >
                This is my account
              </button>
              <button
                type="button"
                className={protoBtn()}
                onClick={() => {
                  closeModal()
                  onConfirm()
                }}
              >
                Yes, I have permission
              </button>
            </>
          ),
        })
        return
      }
      onConfirm()
    },
    [openModal, closeModal]
  )
}
