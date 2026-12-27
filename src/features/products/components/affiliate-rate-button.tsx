import { Pencil } from "lucide-react"

import { AffiliateRateForm } from "@/features/products/components/affiliate-rate-form"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/shared/stores/ui.store"

interface AffiliateRateButtonProps {
  productId: string
  percent: number
  /** Text after the number, for example "affiliate". */
  suffix?: string
  className?: string
}

/** Shows the affiliate commission and opens the form to change it. */
export function AffiliateRateButton({ productId, percent, suffix, className }: AffiliateRateButtonProps) {
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)

  function edit() {
    openModal({
      title: "Affiliate commission",
      body: <AffiliateRateForm productId={productId} percent={percent} onDone={closeModal} />,
    })
  }

  return (
    <button
      type="button"
      className={cn("inline-flex items-center gap-1 font-semibold", className)}
      aria-label={`Change the affiliate commission, now ${percent}%`}
      title="Change the affiliate commission"
      onClick={edit}
    >
      {percent}%{suffix ? ` ${suffix}` : null}
      <Pencil className="size-3" aria-hidden />
    </button>
  )
}
