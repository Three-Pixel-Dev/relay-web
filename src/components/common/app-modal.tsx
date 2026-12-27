import { useEffect, useRef, useState } from "react"
import { XIcon } from "lucide-react"

import { RelayGuyMark } from "@/components/common/relayguy-mark"
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { cn } from "@/lib/utils"
import { useIsMobile } from "@/shared/hooks/use-media-query"
import { useUiStore, type ModalSpec } from "@/shared/stores/ui.store"

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function AppModal() {
  const modal = useUiStore((state) => state.modal)
  const closeModal = useUiStore((state) => state.closeModal)
  const isMobile = useIsMobile()
  const dialogRef = useRef<HTMLElement>(null)
  const [held, setHeld] = useState<ModalSpec | null>(null)

  useEffect(() => {
    if (modal) setHeld(modal)
  }, [modal])

  function dismiss() {
    const onClose = modal?.onClose ?? held?.onClose
    closeModal()
    onClose?.()
  }

  useEffect(() => {
    if (!modal || isMobile) return
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = dialogRef.current
    const focusable = () => (root ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)] : [])
    const preferred = root?.querySelector<HTMLElement>("[data-autofocus]")
    ;(preferred ?? focusable()[0])?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        dismiss()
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
  }, [modal, isMobile, closeModal])

  const spec = modal ?? held

  if (isMobile) {
    return (
      <Drawer
        open={Boolean(modal)}
        onOpenChange={(open) => {
          if (!open && modal) dismiss()
        }}
        onOpenChangeComplete={(open) => {
          if (!open) setHeld(null)
        }}
        showSwipeHandle
      >
        <DrawerContent className="mx-auto max-h-[calc(100dvh-4rem)] max-w-lg bg-card text-card-foreground">
          <DrawerHeader className="flex shrink-0 flex-row items-start justify-between gap-3 px-5 pt-2 pb-3 text-left">
            <DrawerTitle className="min-w-0 flex-1 text-lg font-semibold text-pretty">
              {spec?.title ?? ""}
            </DrawerTitle>
            {spec?.headerAction}
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground hover:bg-muted"
            >
              <XIcon className="size-4" />
            </button>
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1">
            {spec?.body}
          </div>
          {spec?.actions ? (
            <DrawerFooter className="sticky bottom-0 z-10 mt-0 shrink-0 flex-row flex-wrap justify-end gap-2.5 border-t border-border bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {spec.actions}
            </DrawerFooter>
          ) : null}
        </DrawerContent>
      </Drawer>
    )
  }

  if (!modal) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-5 backdrop-blur-md"
      data-close
      onClick={dismiss}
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
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="app-modal-title" className="flex min-w-0 items-center gap-3 text-xl">
            <RelayGuyMark size={44} />
            <span>{modal.title}</span>
          </h2>
          {modal.headerAction}
        </div>
        {modal.body}
        {modal.actions ? (
          <div className="mt-[22px] flex flex-wrap justify-end gap-2.5">{modal.actions}</div>
        ) : null}
      </section>
    </div>
  )
}
