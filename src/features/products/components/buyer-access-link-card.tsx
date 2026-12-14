import { Copy, ExternalLink } from "lucide-react"

import { Spin } from "@/components/common/spin"
import { cardClass, fieldClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useSyncWhopAccessLinkMutation } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

interface BuyerAccessLinkCardProps {
  productId: string
  deliveryUrl: string
  className?: string
}

export function BuyerAccessLinkCard({
  productId,
  deliveryUrl,
  className,
}: BuyerAccessLinkCardProps) {
  const syncAccessLink = useSyncWhopAccessLinkMutation()
  const showToast = useUiStore((state) => state.showToast)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(deliveryUrl)
      showToast("Link copied")
    } catch {
      showToast("Could not copy link.")
    }
  }

  function handleSync() {
    syncAccessLink.mutate(productId, {
      onSuccess: () => showToast("Access link added to your Whop listing."),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  return (
    <div className={cn(cardClass, className)}>
      <h3>Buyer access link</h3>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Buyers can always get their files here — they sign in with the Whop account they bought
        with. This link is also added to your Whop listing. Share it with any buyer who lost their
        download.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          readOnly
          value={deliveryUrl}
          aria-label="Buyer access link"
          className={`${fieldClass} min-w-0 flex-1 text-[13px]`}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className={protoBtn({ variant: "soft" })}
          onClick={() => void handleCopy()}
        >
          <Copy className="size-3.5" />
          Copy
        </button>
        <a
          href={deliveryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={protoBtn({ variant: "ghost" })}
        >
          Open <ExternalLink className="size-3.5" />
        </a>
      </div>
      <div className="mt-3">
        <button
          type="button"
          className={protoBtn({ variant: "soft" })}
          disabled={syncAccessLink.isPending}
          onClick={handleSync}
        >
          {syncAccessLink.isPending ? <Spin /> : null}
          Add link to my Whop listing
        </button>
      </div>
    </div>
  )
}
