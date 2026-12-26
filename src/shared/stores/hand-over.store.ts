import { create } from "zustand"

interface HandOverState {
  /** Product whose build the server handed back to the user (steps 0-3). */
  productId: string | null
  mark: (id: string) => void
  clear: (id: string) => void
}

export const useHandOverStore = create<HandOverState>((set) => ({
  productId: null,
  mark: (id) => set({ productId: id }),
  clear: (id) => set((state) => (state.productId === id ? { productId: null } : state)),
}))
