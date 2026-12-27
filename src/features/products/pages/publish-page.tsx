import { useEffect, useRef, useState } from "react"
import { ArrowRight, ExternalLink, Paperclip, RefreshCw, Save } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"

import { CoverArt, PosterLite, renderTemplateCoverPng } from "@/components/common/cover-art"
import { Spin } from "@/components/common/spin"
import { StageBar } from "@/components/common/stage-bar"
import { ROUTES } from "@/constants/routes"
import { AffiliateRateButton } from "@/features/products/components/affiliate-rate-button"
import { BuyerAccessLinkCard } from "@/features/products/components/buyer-access-link-card"
import { ProductAccessDenied } from "@/features/products/components/product-access-denied"
import { ProductPageSkeleton } from "@/features/products/components/product-page-skeleton"
import { useOwnershipConfirm } from "@/features/products/hooks/use-ownership-confirm"
import { openSourceDialog } from "@/features/start/components/source-dialog"
import { resolveBrandPalette } from "@/lib/brand-palette"
import { cardClass, fieldClass, labelClass, noteClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  useCreateProductMutation,
  useListingDraftMutation,
  useProductQuery,
  useSaveWhopDraftMutation,
  useWhopDraftQuery,
  useWhopPublishMutation,
} from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { ListingDraftResponse } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"
import { money, productName } from "@/util/format"

function parseAffiliateInput(raw: string): { valid: boolean; value: number; error: string | null } {
  const trimmed = raw.trim()
  if (trimmed === "") {
    return { valid: true, value: 0, error: null }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { valid: false, value: 0, error: "Affiliate commission must be a number between 0 and 100." }
  }
  return { valid: true, value: num, error: null }
}

export function PublishPage() {
  const { id = "" } = useParams()
  const { data: product, isLoading } = useProductQuery(id)
  const {
    data: whopDraft,
    isLoading: isDraftLoading,
    error: draftLoadError,
    refetch: refetchDraft,
  } = useWhopDraftQuery(id)
  const { data: catalog } = useCatalogQuery()
  const { data: workspace } = useWorkspaceQuery()
  const publish = useWhopPublishMutation()
  const saveDraft = useSaveWhopDraftMutation()
  const aiSuggest = useListingDraftMutation()
  const addSources = useCreateProductMutation()
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const navigate = useNavigate()
  const confirmOwnership = useOwnershipConfirm()
  const showToast = useUiStore((state) => state.showToast)

  const [price, setPrice] = useState("")
  const [title, setTitle] = useState("")
  const [headline, setHeadline] = useState("")
  const [description, setDescription] = useState("")
  const [affiliate, setAffiliate] = useState("0")
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false)
  const [pendingSuggestion, setPendingSuggestion] = useState<ListingDraftResponse | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isRenderingCover, setIsRenderingCover] = useState(false)

  const hydratedProductRef = useRef<string | null>(null)
  const creatingRef = useRef(false)
  const editVersionRef = useRef(0)
  const aiRequestSeqRef = useRef(0)
  const saveRequestSeqRef = useRef(0)

  // Hydrate persisted draft once per product without ever triggering AI on mount/revisit
  // or overwriting edits typed by the user.
  useEffect(() => {
    if (!product || !whopDraft) return
    if (hydratedProductRef.current === product.id) return
    if (editVersionRef.current > 0) {
      hydratedProductRef.current = product.id
      return
    }
    hydratedProductRef.current = product.id
    setTitle(whopDraft.title ?? "")
    setHeadline(whopDraft.headline ?? "")
    setDescription(whopDraft.description ?? "")
    setPrice(whopDraft.price != null && Number.isFinite(whopDraft.price) ? String(whopDraft.price) : "")
    setAffiliate(
      whopDraft.affiliatePercent != null && Number.isFinite(whopDraft.affiliatePercent)
        ? String(whopDraft.affiliatePercent)
        : "0"
    )
    setHasUnsavedEdits(false)
    setPendingSuggestion(null)
    setAiError(null)
    setSaveError(null)
  }, [product?.id, whopDraft])

  if (isLoading || !catalog) return <ProductPageSkeleton />
  if (!product) return <ProductAccessDenied />

  const checkoutUrl = product.publish.live.whop || whopDraft?.checkoutUrl || null
  const isConnected = Boolean(workspace?.services.whop)
  const hasFiles = (product.files ?? []).length > 0
  const typeSuggestionPrice = product.type
    ? product.typePriceSuggestions?.[product.type]?.price
    : undefined
  const whopFeeText = catalog.services.find((s) => s.id === "whop")?.price
  const palette = product.brand ? resolveBrandPalette(product.brand, catalog.palettes) : null

  const parsedPrice = Number(price)
  const priceValid = price.trim() !== "" && Number.isFinite(parsedPrice) && parsedPrice >= 1
  const affiliateState = parseAffiliateInput(affiliate)
  const descriptionLimit = whopDraft?.whopDescriptionLimit ?? 1500
  const maxIntroLength = whopDraft?.whopDescriptionMaxIntroLength ?? descriptionLimit
  const descriptionTooLong = description.trim().length > maxIntroLength
  const draftLoaded = Boolean(whopDraft) && !draftLoadError
  const hasCoverImage = Boolean(whopDraft?.hasCoverImage)
  // Without a generated cover image, the preview shows the template cover; publish uploads that same art.
  const canUseTemplateCover = Boolean(product.brand && palette)
  const hasPublishableCover = hasCoverImage || canUseTemplateCover
  const brand = product.brand

  const canSaveDraft =
    !checkoutUrl &&
    draftLoaded &&
    !isDraftLoading &&
    !saveDraft.isPending &&
    affiliateState.valid &&
    !descriptionTooLong &&
    (price.trim() === "" || priceValid)

  const canPublish =
    isConnected &&
    hasFiles &&
    draftLoaded &&
    hasPublishableCover &&
    !isRenderingCover &&
    !isDraftLoading &&
    priceValid &&
    affiliateState.valid &&
    !descriptionTooLong &&
    !aiSuggest.isPending &&
    !saveDraft.isPending

  function markEdited() {
    editVersionRef.current += 1
    setHasUnsavedEdits(true)
    setSaveError(null)
  }

  function applySuggestion(res: ListingDraftResponse) {
    editVersionRef.current += 1
    if (res.price != null && Number.isFinite(res.price)) {
      setPrice(String(res.price))
    }
    if (res.title) setTitle(res.title)
    if (res.headline) setHeadline(res.headline)
    if (res.description) setDescription(res.description)
    setHasUnsavedEdits(true)
    setPendingSuggestion(null)
    showToast("AI suggestion applied. Review and save or publish when ready.")
  }

  function handleRequestAiSuggestion() {
    if (aiSuggest.isPending || checkoutUrl) return
    setAiError(null)
    const seq = ++aiRequestSeqRef.current
    const startEditVersion = editVersionRef.current

    aiSuggest.mutate(id, {
      onSuccess: (res) => {
        // Ignore stale AI response if another request started later.
        if (seq !== aiRequestSeqRef.current) return
        const userEditedDuringOrBefore = hasUnsavedEdits || editVersionRef.current !== startEditVersion
        if (userEditedDuringOrBefore || whopDraft?.hasSavedDraft) {
          setPendingSuggestion(res)
          return
        }
        applySuggestion(res)
      },
      onError: (error) => {
        if (seq !== aiRequestSeqRef.current) return
        const msg = apiError(error).message
        setAiError(msg)
        showToast(msg)
      },
    })
  }

  function handleSaveDraft() {
    if (!canSaveDraft) return
    setSaveError(null)
    const seq = ++saveRequestSeqRef.current
    const versionAtSave = editVersionRef.current

    saveDraft.mutate(
      {
        id,
        price: priceValid ? parsedPrice : undefined,
        title: title.trim(),
        headline: headline.trim(),
        description: description.trim(),
        affiliatePercent: affiliateState.value,
      },
      {
        onSuccess: () => {
          if (seq !== saveRequestSeqRef.current) return
          if (editVersionRef.current === versionAtSave) {
            setHasUnsavedEdits(false)
          }
          showToast("Listing draft saved.")
        },
        onError: (error) => {
          if (seq !== saveRequestSeqRef.current) return
          const msg = apiError(error).message
          setSaveError(msg)
          showToast(msg)
        },
      }
    )
  }

  const isThin = product.words > 0 && product.words < 3000
  const showThinActions = isThin && !whopDraft?.incompleteSetup
  const currentProduct = product

  function handleAddSources() {
    if (addSources.isPending || creatingRef.current) return
    openSourceDialog({
      sources: currentProduct.sources,
      onDone: (sources) => {
        const added = sources.filter((s) => !currentProduct.sources.some((p) => p.id === s.id))
        if (!added.length) return
        const keptIds = currentProduct.sources
          .filter((p) => sources.some((s) => s.id === p.id))
          .map((p) => p.id)
        confirmOwnership(added, currentProduct.forElse, () => {
          openModal({
            title: "Build a fuller product?",
            body: (
              <>
                <p className="text-muted-foreground">
                  RelayGuy will start a new product from the current sources plus the {added.length}{" "}
                  new {added.length === 1 ? "one" : "ones"}. &ldquo;{productName(currentProduct)}&rdquo;
                  stays as it is.
                </p>
                <p className="mt-2 text-muted-foreground">
                  The new build uses your AI credit.{" "}
                  {currentProduct.mode === "fast"
                    ? "RelayGuy runs to the first draft, then asks you to approve."
                    : "You approve each step as it goes."}
                </p>
                {hasUnsavedEdits ? (
                  <p className="mt-2 text-muted-foreground">
                    You have unsaved listing changes on this product — they will be lost unless you save
                    the draft first.
                  </p>
                ) : null}
              </>
            ),
            actions: (
              <>
                <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
                  Not now
                </button>
                <button
                  type="button"
                  className={protoBtn()}
                  disabled={addSources.isPending || creatingRef.current}
                  onClick={() => {
                    if (addSources.isPending || creatingRef.current) return
                    creatingRef.current = true
                    closeModal()
                    addSources.mutate(
                      {
                        name: "",
                        input: currentProduct.input,
                        mode: currentProduct.mode,
                        forElse: currentProduct.forElse,
                        client: currentProduct.client,
                        sources: added,
                        copySourcesFromProductId: currentProduct.id,
                        copySourceIds: keptIds,
                      },
                      {
                        onSuccess: (newProduct) => {
                          creatingRef.current = false
                          showToast("New build started. Your finished product is kept.")
                          navigate(ROUTES.build(newProduct.id))
                        },
                        onError: (error) => {
                          creatingRef.current = false
                          showToast(apiError(error).message)
                        },
                      }
                    )
                  }}
                >
                  {addSources.isPending ? <Spin /> : null} Start new build
                </button>
              </>
            ),
          })
        })
      },
    })
  }

  async function handlePublish() {
    if (!canPublish) return
    let templateCoverPng: string | undefined
    if (!hasCoverImage && brand && palette) {
      setIsRenderingCover(true)
      try {
        templateCoverPng = await renderTemplateCoverPng(palette, brand.cover, previewTitle)
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not render the cover image.")
        return
      } finally {
        setIsRenderingCover(false)
      }
    }
    publish.mutate(
      {
        id,
        price: parsedPrice,
        title: title.trim() || undefined,
        headline: headline.trim() || undefined,
        description: description.trim() || undefined,
        affiliatePercent: affiliateState.value,
        templateCoverPng,
      },
      {
        onSuccess: () => {
          setHasUnsavedEdits(false)
          setPendingSuggestion(null)
          showToast("Published to Whop.")
        },
        onError: (error) => showToast(apiError(error).message),
      }
    )
  }

  const previewTitle = title.trim() || product.brand?.title || productName(product)
  const previewHeadline =
    headline.trim() || product.pocket?.h || "Instant-download digital product delivered after payment."
  const previewDescription = description.trim() || whopDraft?.description || ""
  const coverImageUrl =
    product.brand?.coverImageUrls?.[product.brand.cover] ?? whopDraft?.coverImageUrl ?? null
  const sections = whopDraft?.sections ?? []
  const sampleTitle = whopDraft?.sampleTitle ?? null
  const sampleExcerpt = whopDraft?.sampleExcerpt ?? null
  const sampleNote = whopDraft?.sampleNote ?? null

  const affiliateBadgeLabel = !affiliateState.valid
    ? "Invalid affiliate %"
    : affiliateState.value > 0
      ? `${affiliateState.value}% affiliate`
      : "0% affiliate (off)"

  const previewCard = (
    <div className={cardClass}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 className="text-sm">Listing preview</h3>
        {priceValid ? (
          <span className={protoChip({ variant: "mint" })}>{money(parsedPrice)}</span>
        ) : (
          <span className={protoChip()}>—</span>
        )}
      </div>
      <p className="mb-3 text-[11px] text-muted-foreground">
        Approximation of the Whop storefront listing (exact Whop rendering depends on Whop).
      </p>
      <div className="aspect-3/4 w-full overflow-hidden rounded-xl border border-border-strong bg-muted shadow-xs">
        {product.brand && palette ? (
          <CoverArt
            palette={palette}
            variant={product.brand.cover}
            title={previewTitle}
            imageUrl={coverImageUrl}
          />
        ) : (
          <PosterLite />
        )}
      </div>
      <div className="mt-3">
        <b className="block text-sm leading-snug text-foreground">{previewTitle}</b>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{previewHeadline}</p>
        {previewDescription ? (
          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-foreground/90">
            {previewDescription}
          </p>
        ) : null}
        {sections.length > 0 ? (
          <div className="mt-3 border-t border-border pt-2.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              What&apos;s inside ({sections.length})
            </span>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-foreground/90">
              {sections.map((section, idx) => (
                <li key={`${section}-${idx}`}>{section}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="mt-3 border-t border-border pt-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Sample page preview
          </span>
          {sampleExcerpt ? (
            <div className="mt-1.5 rounded-lg border border-border bg-muted/40 p-2.5">
              {sampleTitle ? (
                <b className="block text-[11.5px] text-foreground">{sampleTitle}</b>
              ) : null}
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {sampleExcerpt}
              </p>
              {sampleNote ? (
                <p className="mt-1.5 text-[10.5px] italic text-muted-foreground">{sampleNote}</p>
              ) : null}
            </div>
          ) : (
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {sampleNote || "No partial sample page available yet."}
            </p>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className={protoChip({ variant: "outline" })}>Whop checkout</span>
          {checkoutUrl && whopDraft ? (
            <AffiliateRateButton
              productId={product.id}
              percent={whopDraft.affiliatePercent}
              suffix="affiliate"
              className={protoChip({
                variant: whopDraft.affiliatePercent > 0 ? "sun" : "outline",
                className: "transition-colors hover:border-border-strong",
              })}
            />
          ) : (
            <span className={protoChip({ variant: affiliateState.value > 0 ? "sun" : "outline" })}>
              {affiliateBadgeLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  )

  const storeUrl = product.publish?.listings?.whop?.storeUrl ?? null
  const deliveryUrl = whopDraft?.deliveryUrl ?? product.publish?.listings?.whop?.deliveryUrl ?? null

  const liveCard = checkoutUrl ? (
    <div className={cardClass}>
      <h3>Live on Whop</h3>
      <p className="mt-2.5 text-[13px] text-muted-foreground">
        Buyers pay on Whop and sign in with Whop on the RelayGuy delivery page to verify their
        purchase and download their files. Sales appear on your product overview as Whop reports
        them.
      </p>
      <div className="mt-3 text-[13px]">
        <span className="block font-semibold text-foreground">Product page</span>
        {storeUrl ? (
          <a
            href={storeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 break-all text-[13.5px] font-semibold text-success"
          >
            {storeUrl} <ExternalLink className="size-3" />
          </a>
        ) : (
          <span className="text-muted-foreground">Link unavailable in RelayGuy.</span>
        )}
      </div>
      <div className="mt-3 text-[13px]">
        <span className="block font-semibold text-foreground">Checkout</span>
        <a
          href={checkoutUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 break-all text-[13.5px] font-semibold text-success"
        >
          {checkoutUrl} <ExternalLink className="size-3" />
        </a>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>
          Affiliate setting:{" "}
          <strong className="text-foreground">
            {whopDraft?.affiliatePercent ?? 0}%{" "}
            {(whopDraft?.affiliatePercent ?? 0) === 0 ? "(disabled)" : ""}
          </strong>
        </span>
        <span>·</span>
        <span>
          {whopDraft?.affiliateVerified === true
            ? "Confirmed by Whop API"
            : "Stored locally — confirm in Whop dashboard"}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={ROUTES.product(product.id)} className={protoBtn({ variant: "ghost" })}>
          Product overview
        </Link>
        <Link to={ROUTES.distribute(product.id)} className={protoBtn()}>
          Distribute <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <p className="mt-3 text-[12.5px] text-muted-foreground">
        Listed. Now get it seen — turn on channels and approve a weekly batch. Already-live Whop
        listings are not edited automatically by RelayGuy; you can change the affiliate % here, and make
        any other post-publish updates directly in Whop.
      </p>
    </div>
  ) : null

  const blocker = !hasFiles ? (
    <div className={cn(noteClass, "flex-col items-stretch")}>
      <p className="min-w-0">
        There are no files to sell yet. Finish the Ready step first.{" "}
        <Link to={ROUTES.build(product.id)} className="font-bold text-primary">
          Open build
        </Link>
      </p>
    </div>
  ) : !isConnected ? (
    <div className={cn(noteClass, "flex-col items-stretch")}>
      <p className="min-w-0">
        Connect Whop first so RelayGuy can create the product for you.{" "}
        <Link to={ROUTES.connections} className="font-bold text-primary">
          Open connections
        </Link>
      </p>
    </div>
  ) : whopDraft && !hasPublishableCover ? (
    <div className={cn(noteClass, "flex-col items-stretch")}>
      <p className="min-w-0">
        A cover image is required before publishing so the Whop listing matches your preview.{" "}
        <Link to={ROUTES.build(product.id)} className="font-bold text-primary">
          Add cover in Build
        </Link>
      </p>
    </div>
  ) : null

  const form = (
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3>Sell on Whop</h3>
        <button
          type="button"
          className={protoBtn({ variant: "soft" })}
          disabled={aiSuggest.isPending || isDraftLoading}
          onClick={handleRequestAiSuggestion}
        >
          {aiSuggest.isPending ? <Spin /> : <RefreshCw className="size-3.5" />}
          {aiSuggest.isPending ? "Suggesting…" : "Suggest copy with AI"}
        </button>
      </div>
      <p className="mt-2.5 mb-4 text-[13px] text-muted-foreground">
        Edit and save your listing before publishing. RelayGuy uploads your cover and sample page,
        creates the Whop product and one-time checkout link, and verifies buyers with Whop sign-in
        before serving files.
      </p>
      {blocker}
      {draftLoadError ? (
        <div className={cn(noteClass, "mt-3 flex-col items-stretch")}>
          <p className="min-w-0">Could not load saved draft: {apiError(draftLoadError).message}</p>
        </div>
      ) : null}
      {whopDraft?.incompleteSetup ? (
        <div className={cn(noteClass, "mt-3 flex-col items-stretch")}>
          <p className="min-w-0">
            <strong>Incomplete Whop setup:</strong> Product <code>{whopDraft.externalProductId}</code>{" "}
            was created on Whop, but checkout plan setup did not finish.
            {whopDraft.lastPublishError ? ` Last error: ${whopDraft.lastPublishError}` : ""} Review the setup
            before retrying.
          </p>
        </div>
      ) : null}
      {aiError ? (
        <div className={cn(noteClass, "mt-3 flex-col items-stretch")}>
          <p className="min-w-0">AI suggestion failed: {aiError}</p>
        </div>
      ) : null}
      {pendingSuggestion ? (
        <div className={cn(noteClass, "mt-3 flex-col items-stretch")}>
          <p className="min-w-0 font-semibold text-foreground">AI suggestion ready</p>
          <p className="min-w-0 mt-1 text-xs text-muted-foreground">
            Title: <strong>{pendingSuggestion.title}</strong> · Headline: {pendingSuggestion.headline} · Price:{" "}
            {money(pendingSuggestion.price)}
          </p>
          {pendingSuggestion.description ? (
            <p className="min-w-0 mt-1 text-xs text-muted-foreground">{pendingSuggestion.description}</p>
          ) : null}
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              className={protoBtn({ variant: "soft" })}
              onClick={() => applySuggestion(pendingSuggestion)}
            >
              Replace my current fields
            </button>
            <button
              type="button"
              className={protoBtn({ variant: "ghost" })}
              onClick={() => setPendingSuggestion(null)}
            >
              Keep my edits
            </button>
          </div>
        </div>
      ) : null}
      <div className="mt-4 grid gap-3.5">
        <div>
          <label className={labelClass} htmlFor="publish-price">
            Price (USD)
          </label>
          <input
            id="publish-price"
            className={fieldClass}
            type="number"
            min={1}
            step="0.01"
            inputMode="decimal"
            placeholder={typeSuggestionPrice ? `Suggested ${typeSuggestionPrice}` : "19"}
            value={price}
            onChange={(event) => {
              markEdited()
              setPrice(event.target.value)
            }}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="publish-title">
            Title
          </label>
          <input
            id="publish-title"
            className={fieldClass}
            maxLength={80}
            placeholder={productName(product)}
            value={title}
            onChange={(event) => {
              markEdited()
              setTitle(event.target.value)
            }}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="publish-headline">
            Short headline
          </label>
          <input
            id="publish-headline"
            className={fieldClass}
            maxLength={80}
            value={headline}
            onChange={(event) => {
              markEdited()
              setHeadline(event.target.value)
            }}
          />
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className={labelClass} htmlFor="publish-description">
              Description (sections are appended automatically on Whop)
            </label>
            <span className="text-[11px] text-muted-foreground">
              {description.trim().length} / {maxIntroLength}
            </span>
          </div>
          <textarea
            id="publish-description"
            className={`${fieldClass} min-h-[100px] resize-y`}
            maxLength={maxIntroLength}
            value={description}
            onChange={(event) => {
              markEdited()
              setDescription(event.target.value)
            }}
          />
          {descriptionTooLong ? (
            <p className="mt-1 text-xs text-destructive">
              Description plus included sections exceeds Whop&apos;s {descriptionLimit}-character
              limit. Keep the description at or under {maxIntroLength} characters.
            </p>
          ) : null}
        </div>
        <div>
          <label className={labelClass} htmlFor="publish-affiliate">
            Affiliate commission % (0 = disabled)
          </label>
          <input
            id="publish-affiliate"
            className={fieldClass}
            type="number"
            min={0}
            max={100}
            step="1"
            inputMode="decimal"
            placeholder="0"
            value={affiliate}
            onChange={(event) => {
              markEdited()
              setAffiliate(event.target.value)
            }}
          />
          {affiliateState.error ? (
            <p className="mt-1 text-xs text-destructive">{affiliateState.error}</p>
          ) : (
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Defaults to 0% (affiliates explicitly disabled on Whop).
            </p>
          )}
        </div>
      </div>
      {saveError ? (
        <p className="mt-3 text-xs text-destructive">Could not save draft: {saveError}</p>
      ) : null}
      {isThin ? (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-900">
          <b>Thin product warning:</b> this product is only {product.words.toLocaleString()} words.
          Adding sources starts a new, fuller product and keeps this one — or publish anyway if it&apos;s
          ready as is.
        </div>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {whopFeeText ? (
          <small className="text-xs text-muted-foreground">{whopFeeText}.</small>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={protoBtn({ variant: "ghost" })}
            disabled={!canSaveDraft}
            onClick={handleSaveDraft}
          >
            {saveDraft.isPending ? <Spin /> : <Save className="size-3.5" />}
            {saveDraft.isPending ? "Saving…" : hasUnsavedEdits ? "Save draft" : "Draft saved"}
          </button>
          {showThinActions ? (
            <>
              <button
                type="button"
                className={protoBtn({ variant: "soft" })}
                disabled={!canPublish || publish.isPending}
                onClick={handlePublish}
              >
                {publish.isPending || isRenderingCover ? <Spin /> : null}{" "}
                {whopDraft?.incompleteSetup ? "Retry publish" : "Publish anyway"}
              </button>
              <button
                type="button"
                className={protoBtn()}
                disabled={addSources.isPending}
                onClick={handleAddSources}
              >
                {addSources.isPending ? <Spin /> : <Paperclip className="size-3.5" />}
                {addSources.isPending ? "Starting new build…" : "Add sources"}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={protoBtn()}
              disabled={!canPublish || publish.isPending}
              onClick={handlePublish}
            >
              {publish.isPending || isRenderingCover ? <Spin /> : null}{" "}
              {whopDraft?.incompleteSetup ? "Retry publish" : "Approve & Publish to Whop"}
            </button>
          )}
        </div>
      </div>
    </div>
  )

  const loadingDraftCard = (
    <div className={cardClass}>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spin /> Loading saved listing draft…
      </div>
    </div>
  )

  const draftErrorCard = (
    <div className={cardClass}>
      <h3>Could not load saved listing draft</h3>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {draftLoadError ? apiError(draftLoadError).message : "Unable to load your saved draft."} To
        avoid overwriting an existing draft, editing and publishing are disabled until the draft
        loads.
      </p>
      <div className="mt-4">
        <button
          type="button"
          className={protoBtn({ variant: "soft" })}
          onClick={() => void refetchDraft()}
        >
          <RefreshCw className="size-3.5" /> Retry loading draft
        </button>
      </div>
    </div>
  )

  return (
    <>
      <StageBar product={product} />
      <div className="mb-[18px]">
        <h1 className="text-[30px]">Publish</h1>
        <p className="text-[13px] text-muted-foreground">{productName(product)}</p>
      </div>
      <div className="grid max-w-[1020px] grid-cols-[minmax(0,1fr)_320px] items-start gap-6 max-lg:grid-cols-1">
        <div className="space-y-4">
          {liveCard ?? (isDraftLoading ? loadingDraftCard : draftLoaded ? form : draftErrorCard)}
          {checkoutUrl && deliveryUrl ? (
            <BuyerAccessLinkCard productId={product.id} deliveryUrl={deliveryUrl} />
          ) : null}
        </div>
        {previewCard}
      </div>
    </>
  )
}
