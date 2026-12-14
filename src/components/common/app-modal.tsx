import { useEffect, useRef } from "react"

import { RelayGuyMark } from "@/components/common/relayguy-mark"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/shared/stores/ui.store"

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function AppModal() {
  const modal = useUiStore((state) => state.modal)
  const closeModal = useUiStore((state) => state.closeModal)
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!modal) return
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = dialogRef.current
    const focusable = () => (root ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)] : [])
    focusable()[0]?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        closeModal()
        return
      }
      if (event.key !== "Tab" || !root) return
      const nodes = focusable()
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !root.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previouslyFocused?.focus()
    }
  }, [modal, closeModal])

  if (!modal) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-5 backdrop-blur-md"
      data-close
      onClick={() => {
        const onClose = modal.onClose
        closeModal()
        onClose?.()
      }}
    >
      <section
        ref={dialogRef}
        className={cn(
          "max-h-[92vh] w-full max-w-[640px] overflow-auto rounded-[22px] border border-border-strong bg-card p-[26px]",
          modal.wide && "max-w-[900px]"
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="app-modal-title" className="mb-2 flex items-center gap-3 text-xl">
          <RelayGuyMark size={44} />
          <span>{modal.title}</span>
        </h2>
        {modal.body}
        {modal.actions ? (
          <div className="mt-[22px] flex flex-wrap justify-end gap-2.5">{modal.actions}</div>
        ) : null}
      </section>
    </div>
  )
}
