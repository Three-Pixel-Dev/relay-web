import { AffiliateRateButton } from "@/features/products/components/affiliate-rate-button"
import { useWhopDraftQuery } from "@/shared/queries/product.query"

/** What turning on uses when the product has no commission yet. */
const DEFAULT_PERCENT = 30

interface AffiliateCardTextProps {
  productId: string
  /** The card's text, with {rate} where the commission goes. */
  text: string
}

/** The Affiliates card's text with the product's own commission in it. */
export function AffiliateCardText({ productId, text }: AffiliateCardTextProps) {
  const { data: draft } = useWhopDraftQuery(productId)
  const [before, after] = text.split("{rate}")

  return (
    <>
      {before}
      {draft ? (
        <AffiliateRateButton
          productId={productId}
          percent={draft.affiliatePercent || DEFAULT_PERCENT}
          className="text-foreground underline decoration-dotted underline-offset-2 hover:decoration-solid"
        />
      ) : (
        "…"
      )}
      {after}
    </>
  )
}
