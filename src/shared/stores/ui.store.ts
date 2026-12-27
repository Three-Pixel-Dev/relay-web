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
  showToast: (message: string) => void
  openModal: (modal: ModalSpec) => void
  closeModal: () => void
}

let toastTimer: number | undefined

export const useUiStore = create<UiState>((set) => ({
  toast: null,
  modal: null,
  showToast: (message) => {
    window.clearTimeout(toastTimer)
    set({ toast: message })
    // Longer messages (API 422s) need more time to read before dismiss.
    const ms = message.length > 80 ? 6500 : 2800
    toastTimer = window.setTimeout(() => set({ toast: null }), ms)
  },
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),
}))
