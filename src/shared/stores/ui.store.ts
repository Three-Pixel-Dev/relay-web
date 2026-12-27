import { create } from "zustand"

import type { ReactNode } from "react"

export interface ModalSpec {
  title: string
  body: ReactNode
  actions?: ReactNode
  /** Shown beside the title. */
  headerAction?: ReactNode
  wide?: boolean
  onClose?: () => void
}

interface UiState {
  toast: string | null
  modal: ModalSpec | null
  /** Timestamp of the last SUB_REQUIRED plan popup, so per-page toasts stay quiet. */
  lastPlanPromptAt: number | null
  showToast: (message: string) => void
  openModal: (modal: ModalSpec) => void
  closeModal: () => void
}

let toastTimer: number | undefined

export const useUiStore = create<UiState>((set, get) => ({
  toast: null,
  modal: null,
  lastPlanPromptAt: null,
  showToast: (message) => {
    // A SUB_REQUIRED popup opened just now already explains the failure.
    const lastPlanPromptAt = get().lastPlanPromptAt
    if (lastPlanPromptAt && Date.now() - lastPlanPromptAt < 1000) {
      return
    }
    window.clearTimeout(toastTimer)
    set({ toast: message })
    // Longer messages (API 422s) need more time to read before dismiss.
    const ms = message.length > 80 ? 6500 : 2800
    toastTimer = window.setTimeout(() => set({ toast: null }), ms)
  },
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),
}))
