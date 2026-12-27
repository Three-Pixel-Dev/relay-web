import { Copy } from "lucide-react"

import { Spin } from "@/components/common/spin"
import { useCreateAffiliateLinkMutation } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { AffiliateCreator } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

const smallButton =
  "inline-flex min-h-8 items-center gap-1.5 rounded-md bg-secondary px-2.5 font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-border disabled:opacity-50"

interface AffiliateLinkCellProps {
  productId: string
  creator: AffiliateCreator
}

/** The creator's link with a copy button, or the way to get one. */
export function AffiliateLinkCell({ productId, creator }: AffiliateLinkCellProps) {
  const showToast = useUiStore((state) => state.showToast)
  const createLink = useCreateAffiliateLinkMutation(productId)

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      showToast("Link copied")
    } catch {
      showToast("Could not copy link.")
    }
  }

  function getLink() {
    createLink.mutate(creator.id, {
      onSuccess: (result) =>
        showToast(
          result.link
            ? `Link ready for ${result.name}.`
            : `${result.name} has no Whop account with this email, so Whop could not pay them.`
        ),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  const { link } = creator
  if (link) {
    return (
      <button
        type="button"
        className={smallButton}
        aria-label={`Copy the affiliate link for ${creator.name}`}
        title="Copy link"
        onClick={() => void copy(link)}
      >
        <span className="font-mono">***{link.slice(-4)}</span>
        <Copy className="size-3.5" aria-hidden />
      </button>
    )
  }

  const noAccount = creator.linkStatus === "no_account"
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {noAccount ? <span className="text-muted-foreground">No Whop account</span> : null}
      <button
        type="button"
        className={smallButton}
        disabled={createLink.isPending}
        aria-label={`${noAccount ? "Check Whop again" : "Get the affiliate link"} for ${creator.name}`}
        onClick={getLink}
      >
        {createLink.isPending ? <Spin /> : null}
        {noAccount ? "Check again" : "Get link"}
      </button>
    </span>
  )
}
