import { useEffect, useState } from "react"
import { Check, ChevronDown, ChevronUp, Download, Paperclip, Plus, RefreshCw, Sparkles, X } from "lucide-react"

import { AuthGraphic, CoverArt } from "@/components/common/cover-art"
import { MarkdownText } from "@/components/common/markdown-text"
import { ChipDot, Spin } from "@/components/common/spin"
import { SourceChips } from "@/components/common/source-chips"
import { followThreadToEnd } from "@/features/products/components/thread-pane"
import { useOwnershipConfirm } from "@/features/products/hooks/use-ownership-confirm"
import { openSourceDialog } from "@/features/start/components/source-dialog"
import { ensureGoogleFontLoaded, resolveBrandPalette } from "@/lib/brand-palette"
import { fieldClass, kvClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import {
  useAddSectionMutation,
  useAddSourcesMutation,
  usePatchProductPocketMutation,
  usePatchProductTypeMutation,
  useRegenerateSectionMutation,
  useReingestSourcesMutation,
  useRemoveSectionMutation,
  useRemoveSourceMutation,
  useUpdateBrandMutation,
} from "@/shared/queries/product.query"
import { openPlanPicker } from "@/lib/require-sub"
import { useUiStore } from "@/shared/stores/ui.store"
import { useHandOverStore } from "@/shared/stores/hand-over.store"
import { apiError } from "@/util/api-error"
import { downloadProductFile } from "@/shared/services/product.service"
import type {
  Pocket,
  Product,
  ProductFile,
  ProductType,
  RelayCatalog,
  TypePriceSuggestion,
} from "@/shared/types/relay"
import { pagesLabel, pluralize } from "@/util/format"
import { stripMarkdown } from "@/util/markdown"

interface StepCardProps {
  product: Product
  index: number
  catalog: RelayCatalog
}

export function StepCard({ product, index, catalog }: StepCardProps) {
  const step = product.steps[index]
  const live = index === product.cur && product.stage === "build"
  const title = catalog.buildSteps[index]
  const status =
    step.status === "done" ? (
      <span className={protoChip({ variant: "mint" })}>
        <ChipDot />
        Done
      </span>
    ) : step.status === "running" ? (
      <span className={protoChip({ variant: "sun" })}>
        <Spin />
        Working
      </span>
    ) : step.status === "quality_gate" ? (
      <span className={protoChip({ variant: "sun" })}>
        <ChipDot />
        Check sources
      </span>
    ) : step.status === "review" || step.status === "gate" ? (
      <span className={protoChip({ variant: "sun" })}>
        <ChipDot />
        Your call
      </span>
    ) : live ? (
      <span className={protoChip({ variant: "sun" })}>
        <ChipDot />
        Waiting for you
      </span>
    ) : (
      <span className={protoChip()}>Up next</span>
    )

  return (
    <div
      className={cn(
        "max-w-[min(100%,42rem)] overflow-hidden rounded-lg border-[1.5px] border-border-strong bg-card",
        step.status === "done" && "border-border",
        live && "border-primary"
      )}
      id={`step-${index}`}
    >
      <header className="flex items-center justify-between gap-2.5 border-b border-border bg-muted px-4 py-3">
        <b className="text-sm">
          {index + 1}. {title}
        </b>
        {status}
      </header>
      <div className="p-4">
        <StepBody product={product} index={index} catalog={catalog} />
      </div>
    </div>
  )
}

function ProgressLines({ lines }: { lines: string[] }) {
  return (
    <div className="mt-3 grid gap-1.5 text-[13px] text-muted-foreground">
      {lines.map((line, index) => (
        <div className="flex items-center gap-2" key={`${line}-${index}`}>
          {index < lines.length - 1 ? (
            <span className="text-success">
              <Check className="size-3" />
            </span>
          ) : (
            <Spin />
          )}
          {line}
        </div>
      ))}
    </div>
  )
}

function StepBody({
  product,
  index,
  catalog,
}: {
  product: Product
  index: number
  catalog: RelayCatalog
}) {
  const step = product.steps[index]
  const addSources = useAddSourcesMutation()
  const removeSource = useRemoveSourceMutation()
  const reingestSources = useReingestSourcesMutation()
  const showToast = useUiStore((state) => state.showToast)
  const confirmOwnership = useOwnershipConfirm()
  const markHandedOver = useHandOverStore((state) => state.mark)

  if (index === 0) {
    const youtubeSources = product.sources.filter((s) => s.kind === "youtube")
    const coveredYoutubeSources = youtubeSources.filter((s) => Boolean(s.youtubeCoverage))
    const hasLegacyYoutubeSource =
      Boolean(product.profile) &&
      youtubeSources.some((s) => s.status === "ready" && !s.youtubeCoverage)
    const canReingest =
      product.stage === "build" &&
      product.cur === 0 &&
      step.status !== "running" &&
      step.status !== "done"

    return (
      <>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          {product.input ||
            (product.sources.length
              ? "RelayGuy takes the subject from the sources."
              : "No input given; RelayGuy proposes from what sells.")}
          {product.forElse ? (
            <span className={cn(protoChip({ variant: "lilac" }), "ml-1.5")}>
              Built for {product.client || "a client"}
            </span>
          ) : null}
        </p>
        {product.sources.length ? (
          <SourceChips
            sources={product.sources}
            onRemove={
              step.status === "done"
                ? undefined
                : (id) => {
                    markHandedOver(product.id)
                    removeSource.mutate({ id: product.id, sourceId: id })
                  }
            }
          />
        ) : null}
        {coveredYoutubeSources.length > 0 ? (
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
            {coveredYoutubeSources.map((source) => {
              const cov = source.youtubeCoverage!
              return (
                <div
                  key={`yt-cov-${source.id}`}
                  className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5 rounded-md border border-border bg-muted/60 px-3.5 py-2.5 text-[12.5px]"
                >
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <b className="min-w-0 max-w-full truncate font-medium text-foreground">{source.name}</b>
                    <span className="font-medium text-foreground">
                      Videos with text: {cov.videosWithText} / {cov.videosChecked}
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    YouTube captions: {cov.captionedVideos} · Audio transcribed:{" "}
                    {cov.transcribedVideos}
                  </div>
                  {cov.missingVideos.length > 0 ? (
                    <div className="mt-1 grid gap-1 rounded border border-border bg-background/70 px-2.5 py-2 text-[12px] text-muted-foreground">
                      <b className="font-medium text-foreground">
                        Missing text ({cov.missingVideos.length}{" "}
                        {cov.missingVideos.length === 1 ? "video" : "videos"})
                      </b>
                      <ul className="grid gap-0.5 pl-4 list-disc">
                        {cov.missingVideos.slice(0, 5).map((mv) => (
                          <li key={`${source.id}-${mv.videoId}`}>
                            <span className="font-medium text-foreground">{mv.title}</span>:{" "}
                            {mv.reason}
                          </li>
                        ))}
                      </ul>
                      {cov.missingVideos.length > 5 ? (
                        <span>
                          …and {cov.missingVideos.length - 5} more videos without captions or
                          transcripts.
                        </span>
                      ) : null}
                      <span>
                        Upload audio, video, or a transcript file (.mp3, .mp4, .srt, .txt) using{" "}
                        <b>Add sources</b> to include missing videos.
                      </span>
                    </div>
                  ) : null}
                  {cov.warnings.length > 0 ? (
                    <div className="text-[12px] text-muted-foreground">
                      {cov.warnings.slice(0, 2).map((w, wIdx) => (
                        <p key={`${source.id}-warn-${wIdx}`}>{w}</p>
                      ))}
                      {cov.warnings.length > 2 ? (
                        <p>+{cov.warnings.length - 2} more short-caption warnings.</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : null}
        {hasLegacyYoutubeSource ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
            <span>
              Caption coverage wasn’t recorded when this YouTube source was originally read.
              Re-read sources to index verified captions or audio transcripts.
            </span>
            {canReingest ? (
              <button
                type="button"
                className={cn(protoBtn({ variant: "soft" }), "text-xs")}
                disabled={reingestSources.isPending}
                onClick={() => {
                  followThreadToEnd()
                  reingestSources.mutate(product.id, {
                    onError: (err) => showToast(apiError(err).message),
                  })
                }}
              >
                <RefreshCw className="size-3.5" />
                {reingestSources.isPending ? "Re-reading…" : "Re-read sources"}
              </button>
            ) : null}
          </div>
        ) : null}
        {product.instagramCoverage ? (
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1 rounded-md border border-border bg-muted/60 px-3.5 py-2.5 text-[12.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="font-medium text-foreground">Instagram post-page captions read</b>
              <span className="font-medium text-foreground">
                {product.instagramCoverage.status === "complete"
                  ? product.instagramCoverage.postPageCaptionsRead ?? 0
                  : product.instagramCoverage.status === "partial"
                    ? `Incomplete (${product.instagramCoverage.knownPostPageCaptionsRead ?? 0} from ${product.instagramCoverage.knownSourcesCount} of ${product.instagramCoverage.readySourcesCount} sources)`
                    : "Unavailable (recorded before caption tracking)"}
              </span>
            </div>
            <span className="text-[12px] text-muted-foreground">
              Public post metadata may contain partial captions, and reels are not transcribed.
              {product.instagramCoverage.multipleSources
                ? " Counts are summed across Instagram sources without cross-source deduplication."
                : ""}
            </span>
          </div>
        ) : null}
        {step.status !== "done" && step.status !== "running" ? (
          <button
            type="button"
            className={cn(protoBtn({ variant: "soft" }), "mt-2.5")}
            onClick={() =>
              openSourceDialog({
                sources: product.sources,
                onDone: (sources) => {
                  const added = sources.filter(
                    (s) => !product.sources.some((p) => p.id === s.id)
                  )
                  if (added.length) {
                    confirmOwnership(added, product.forElse, () => {
                      followThreadToEnd()
                      markHandedOver(product.id)
                      addSources.mutate({ id: product.id, sources: added })
                    })
                  }
                },
              })
            }
          >
            <Paperclip className="size-3.5" /> Add sources
          </button>
        ) : null}
        {step.progress ? <ProgressLines lines={step.progress} /> : null}
        {(step.progress?.some((line) => line.toLowerCase().includes("transcribing audio")) ||
          (product.profile?.read?.videosTranscribed ?? 0) > 0) ? (
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Note: Audio transcription uses extra AI spend and takes longer than YouTube captions.
          </p>
        ) : null}
        {step.status === "quality_gate" ? (
          <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-muted-foreground">
            {product.qualityWarning ||
              step.qualityWarning ||
              "This source is too thin to build a product from. Add more sources or tell us what you know."}
          </p>
        ) : null}
        {product.profile ? (
          <div className="mt-3.5 grid gap-2.5 rounded-md border border-border-strong bg-muted p-4">
            <div className="flex flex-wrap items-center justify-between gap-3.5">
              <b>{product.forElse ? "Creator overview" : "What your sources say"}</b>
              <span className="text-[13px] text-muted-foreground">
                {[
                  product.profile.read.videosChecked != null &&
                  product.profile.read.videosChecked > 0
                    ? `Videos with text: ${product.profile.read.videos} / ${product.profile.read.videosChecked} (YouTube captions: ${product.profile.read.videosCaptioned ?? 0} · Audio transcribed: ${product.profile.read.videosTranscribed ?? 0})`
                    : product.profile.read.videos
                      ? pluralize(product.profile.read.videos, "video")
                      : "",
                  product.profile.read.docs ? pluralize(product.profile.read.docs, "doc") : "",
                  !product.instagramCoverage && product.profile.read.posts
                    ? pluralize(product.profile.read.posts, "post")
                    : "",
                  pluralize(product.profile.read.passages, "passage"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            {product.qualityWarning ? (
              <p className="rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground whitespace-pre-line">
                {product.qualityWarning}
              </p>
            ) : null}
            {product.profile.viable === false ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={protoChip({ variant: "sun" })}>
                    <ChipDot />
                    Not viable for a paid product — add a real content source
                  </span>
                </div>
                {product.profile.verdict ? (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {product.profile.verdict}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <div className={cn(kvClass, "items-start gap-4")}>
                  <span className="w-[118px] shrink-0 text-muted-foreground max-md:w-auto">Niche</span>
                  <b className="flex-1 text-left font-medium leading-relaxed">{product.profile.niche}</b>
                </div>
                <div className={cn(kvClass, "items-start gap-4")}>
                  <span className="w-[118px] shrink-0 text-muted-foreground max-md:w-auto">
                    Transformation
                  </span>
                  <b className="flex-1 text-left font-medium leading-relaxed">
                    {product.profile.transformation}
                  </b>
                </div>
                <div className="grid gap-2">
                  {product.profile.themes.map((theme) => {
                    const evidenceLabel =
                      theme.level === "High"
                        ? "Strong in your sources"
                        : theme.level === "Medium-high"
                          ? "Some support in your sources"
                          : "Little support in your sources";
                    return (
                      <div
                        key={theme.t}
                        className="rounded-xl border border-border bg-foreground/3 px-3.5 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3.5">
                          <b>{theme.t}</b>
                          <span
                            className={protoChip({
                              variant:
                                theme.level === "High"
                                  ? "mint"
                                  : theme.level === "Medium"
                                    ? "outline"
                                    : "sun",
                            })}
                          >
                            {evidenceLabel}
                          </span>
                        </div>
                        <small className="mt-1 block text-[12.5px] leading-relaxed text-muted-foreground">
                          {theme.d}
                        </small>
                      </div>
                    );
                  })}
                  <p className="text-[12px] text-muted-foreground">
                    These labels show how much of your upload supports each theme — not how profitable it is.
                  </p>
                </div>
                <div className={cn(kvClass, "items-start gap-4")}>
                  <span className="w-[118px] shrink-0 text-muted-foreground max-md:w-auto">Verdict</span>
                  <b className="flex-1 text-left font-medium leading-relaxed">{product.profile.verdict}</b>
                </div>
                <div className={cn(kvClass, "items-start gap-4")}>
                  <span className="w-[118px] shrink-0 text-muted-foreground max-md:w-auto">Audience</span>
                  <b className="flex-1 text-left font-medium leading-relaxed">{product.profile.audience}</b>
                </div>
                <div className={cn(kvClass, "items-start gap-4")}>
                  <span className="w-[118px] shrink-0 text-muted-foreground max-md:w-auto">Voice</span>
                  <b className="flex-1 text-left font-medium leading-relaxed">{product.profile.voice}</b>
                </div>
              </>
            )}
          </div>
        ) : null}
      </>
    )
  }

  if (index === 1) {
    return <PocketsStepBody product={product} />
  }

  if (index === 2) {
    return <TypesStepBody product={product} catalog={catalog} />
  }

  if (index === 3) {
    return <StructureStepBody product={product} />
  }

  if (index === 4) {
    return <ManuscriptStepBody product={product} />
  }

  if (index === 5) {
    return <BrandingStepBody product={product} catalog={catalog} />
  }

  return <ReadyStepBody product={product} catalog={catalog} />
}

const FILE_TYPE_LABELS: Record<string, string> = {
  pdf_letter: "PDF Letter",
  pdf_a4: "PDF A4",
  epub: "EPUB",
  docx: "DOCX",
  mockups: "Mockups",
  html: "Canva-editable",
}

function ReadyStepBody({ product, catalog }: { product: Product; catalog: RelayCatalog }) {
  const step = product.steps[6]
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const showToast = useUiStore((state) => state.showToast)
  const files = product.files ?? []
  const palette = resolveBrandPalette(product.brand, catalog.palettes)
  const title = product.brand?.title || product.name || "Untitled product"
  const previewSections = product.structure.slice(0, 11)

  async function handleDownload(file: ProductFile) {
    setDownloadingId(file.id)
    try {
      await downloadProductFile(product.id, file.id, `${file.fileType}-v${file.version}`)
    } catch (error) {
      if (!openPlanPicker(error)) showToast(apiError(error).message)
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {files.length
          ? `Pages laid out (${pagesLabel(product)}) and files packaged. Download any format below — they are yours.`
          : "RelayGuy lays out your pages and packages US Letter PDF, A4 PDF, EPUB, DOCX, mockups, and a Canva-editable HTML pack."}
      </p>
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {files.length > 0 ? (
        <div className="mt-3.5 grid gap-4">
          {palette ? (
            <div className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
              <div className="overflow-hidden rounded-lg border border-border-strong bg-muted shadow-xs">
                <CoverArt
                  palette={palette}
                  variant={product.brand?.cover ?? 0}
                  title={title}
                  imageUrl={product.brand?.coverImageUrls?.[product.brand.cover] ?? null}
                />
              </div>
              {previewSections.map((sec, idx) => {
                const secImgUrl = product.brand?.pageGraphicUrls?.[sec.id] ?? null
                return (
                  <div
                    key={sec.id || `${sec.title}-${idx}`}
                    className="flex aspect-3/4 flex-col justify-between overflow-hidden rounded-lg border border-border p-2.5 text-[10px]"
                    style={{
                      backgroundColor: palette.cols[0],
                      color: palette.cols[1],
                    }}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <span
                        className="block text-[8px] font-bold uppercase tracking-wider"
                        style={{ color: palette.cols[2] }}
                      >
                        Section {idx + 1}
                      </span>
                      <b className="mt-0.5 line-clamp-2 block text-[10.5px] leading-snug">
                        {sec.title}
                      </b>
                      <div
                        className="my-1.5 h-px w-full"
                        style={{ backgroundColor: palette.cols[3] }}
                      />
                      {secImgUrl ? (
                        <AuthGraphic
                          imageUrl={secImgUrl}
                          alt={sec.title}
                          className="mb-1.5 h-14 w-full rounded object-cover"
                        />
                      ) : null}
                      <p
                        className={cn(
                          "text-[9px] leading-relaxed",
                          secImgUrl ? "line-clamp-2" : "line-clamp-4"
                        )}
                        style={{ color: palette.cols[4] }}
                      >
                        {stripMarkdown(sec.text || sec.moment || "Laid out page")}
                      </p>
                    </div>
                    <span className="text-[8px]" style={{ color: palette.cols[4] }}>
                      Section {idx + 1}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {files.map((file) => {
              const label = FILE_TYPE_LABELS[file.fileType] ?? file.fileType.toUpperCase()
              const busy = downloadingId === file.id
              return (
                <button
                  key={file.id}
                  type="button"
                  disabled={busy}
                  onClick={() => handleDownload(file)}
                  className={cn(protoBtn({ variant: "soft" }), "text-xs")}
                >
                  <Download className="size-3.5" />
                  {busy ? "Downloading…" : label}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </>
  )
}

function BrandingStepBody({ product, catalog }: { product: Product; catalog: RelayCatalog }) {
  const step = product.steps[5]
  const updateBrand = useUpdateBrandMutation()
  const brand = product.brand
  const [titleDraft, setTitleDraft] = useState<string | null>(null)
  const [authorDraft, setAuthorDraft] = useState<string | null>(null)
  const canEdit = product.stage === "build" && product.cur === 5 && step.status === "review"
  const titleValue = titleDraft ?? (brand?.title ?? "")
  const authorValue = authorDraft ?? (product.authorName ?? "")

  const palette = resolveBrandPalette(brand, catalog.palettes)

  useEffect(() => {
    if (palette) {
      ensureGoogleFontLoaded(palette.display)
      ensureGoogleFontLoaded(palette.body)
    }
  }, [palette])

  function previewImageUrl(variant: number) {
    return brand?.coverImageUrls?.[variant] ?? null
  }

  function selectCover(variant: number) {
    if (!canEdit || !brand || variant === brand.cover) return
    updateBrand.mutate({ id: product.id, cover: variant })
  }

  function saveTitle(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = titleValue.trim()
    if (!trimmed || !canEdit || trimmed === brand?.title) return
    updateBrand.mutate({ id: product.id, title: trimmed }, { onSuccess: () => setTitleDraft(null) })
  }

  function saveAuthor(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = authorValue.trim()
    if (!canEdit || trimmed === (product.authorName ?? "").trim()) return
    updateBrand.mutate(
      { id: product.id, authorName: trimmed },
      { onSuccess: () => setAuthorDraft(null) }
    )
  }

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {brand
          ? "Custom cover title, AI-designed color palette, typography, and three cover options."
          : "RelayGuy designs a custom color palette, font pairing, cover title, and three cover options for your product."}
      </p>
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {product.qualityWarning && product.cur === 5 ? (
        <p className="mt-2.5 text-xs text-muted-foreground">{product.qualityWarning}</p>
      ) : null}
      {brand && palette ? (
        <div className="mt-3.5 grid grid-cols-[180px_minmax(0,1fr)] items-start gap-4 max-sm:grid-cols-1">
          <div className="aspect-3/4 self-start overflow-hidden rounded-xl border border-border-strong bg-muted shadow-sm">
            <CoverArt
              palette={palette}
              variant={brand.cover}
              title={titleValue || brand.title}
              imageUrl={previewImageUrl(brand.cover)}
            />
          </div>

          <div className="grid content-start gap-3.5">
            <form onSubmit={saveTitle} className="grid gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Cover title</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  className={cn(fieldClass, "flex-1 py-2 text-[13px]")}
                  value={titleValue}
                  disabled={!canEdit}
                  onChange={(e) => setTitleDraft(e.target.value)}
                />
                {canEdit && titleValue.trim() && titleValue.trim() !== brand.title ? (
                  <button
                    type="submit"
                    className={protoBtn({ variant: "soft" })}
                    disabled={updateBrand.isPending}
                  >
                    Save
                  </button>
                ) : null}
              </div>
            </form>

            <form onSubmit={saveAuthor} className="grid gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Author name</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Optional byline for covers & export"
                  className={cn(fieldClass, "flex-1 py-2 text-[13px]")}
                  value={authorValue}
                  disabled={!canEdit}
                  onChange={(e) => setAuthorDraft(e.target.value)}
                />
                {canEdit && authorValue.trim() !== (product.authorName ?? "").trim() ? (
                  <button
                    type="submit"
                    className={protoBtn({ variant: "soft" })}
                    disabled={updateBrand.isPending}
                  >
                    Save
                  </button>
                ) : null}
              </div>
            </form>

            <div className="grid gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">
                Palette &amp; typography
              </span>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted p-3">
                <div className="min-w-0">
                  <div className="mb-1.5 flex gap-1.5">
                    {palette.cols.slice(0, 5).map((col, idx) => (
                      <span
                        key={`${col}-${idx}`}
                        title={col}
                        className="size-4 rounded-full border border-black/15"
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                  <b className="block text-xs text-foreground">{palette.name}</b>
                  <small className="block text-[11.5px] text-dim">
                    {palette.display} / {palette.body}
                  </small>
                </div>
                {canEdit ? (
                  <small className="text-[11px] text-dim">
                    Want a different palette? Use Suggest a change below.
                  </small>
                ) : null}
              </div>
            </div>

            <div className="grid gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Cover layout</span>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((variant) => {
                  const active = brand.cover === variant
                  return (
                    <button
                      key={variant}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => selectCover(variant)}
                      className={cn(
                        "overflow-hidden rounded-lg border-2 border-transparent transition-colors disabled:cursor-default",
                        active && "border-primary",
                        canEdit && "cursor-pointer hover:border-border-strong"
                      )}
                    >
                      <CoverArt
                        palette={palette}
                        variant={variant}
                        title={titleValue || brand.title}
                        imageUrl={previewImageUrl(variant)}
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

function ManuscriptStepBody({ product }: { product: Product }) {
  const step = product.steps[4]
  const regenerate = useRegenerateSectionMutation()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const sections = product.structure
  const doneCount = sections.filter((s) => s.status === "done").length
  const totalWords =
    product.words || sections.reduce((sum, s) => sum + (s.words || 0), 0)
  const pagesText = pagesLabel(product)
  const canRegenerate =
    product.stage === "build" &&
    product.cur === 4 &&
    (step.status === "gate" || step.status === "review")

  // Focus user-selected section if still present, else current live section, else latest done section
  const liveSection = sections.find((s) => s.status === "live")
  const latestDone = [...sections].reverse().find((s) => s.status === "done")
  const focused =
    (selectedId ? sections.find((s) => s.id === selectedId) : null) ||
    liveSection ||
    latestDone ||
    sections[0] ||
    null

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        Written one section at a time, citing your indexed sources. RelayGuy stops after the first
        section so you can approve the voice before writing the rest.
      </p>
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {sections.length ? (
        <div className="mt-3.5 grid grid-cols-[minmax(0,220px)_minmax(0,1fr)] gap-3 max-xl:grid-cols-1">
          <div className="grid min-w-0 content-start gap-1">
            {sections.map((sec, idx) => {
              const isFocused = focused?.id === sec.id
              return (
                <button
                  key={sec.id || `${sec.title}-${idx}`}
                  type="button"
                  title={sec.title}
                  onClick={() => setSelectedId(sec.id)}
                  className={cn(
                    "flex w-full min-w-0 items-center gap-2 overflow-hidden rounded-lg border border-transparent px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted",
                    isFocused && "border-border-strong bg-muted text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-bold text-muted-foreground",
                      sec.status === "done" && "bg-success/20 text-success",
                      sec.status === "live" && "bg-primary/20 text-primary"
                    )}
                  >
                    {sec.status === "done" ? (
                      <Check className="size-3" />
                    ) : sec.status === "live" ? (
                      <Spin />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {sec.title}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="min-w-0 rounded-xl border border-border-strong bg-muted p-4">
            {focused ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                  <div className="min-w-0">
                    <b className="block text-sm text-foreground">{focused.title}</b>
                    {focused.moment ? (
                      <small className="mt-0.5 block text-xs text-muted-foreground">
                        {focused.moment}
                      </small>
                    ) : null}
                  </div>
                  {canRegenerate && focused.status === "done" ? (
                    <button
                      type="button"
                      className={cn(protoBtn({ variant: "soft" }), "px-2.5 py-1.5 text-xs max-md:min-h-8 max-md:px-2.5 max-md:py-2")}
                      disabled={regenerate.isPending}
                      onClick={() => {
                        if (regenerate.isPending) return
                        followThreadToEnd()
                        regenerate.mutate({ id: product.id, sectionId: focused.id })
                      }}
                    >
                      <RefreshCw className="size-3" /> Regenerate
                    </button>
                  ) : null}
                </div>

                {focused.status === "live" ? (
                  <div className="flex items-center gap-2 py-8 text-[13px] text-muted-foreground">
                    <Spin /> Writing this section…
                  </div>
                ) : focused.text ? (
                  <>
                    <div className="mt-3 max-h-[360px] overflow-y-auto pr-1">
                      <MarkdownText>{focused.text}</MarkdownText>
                    </div>
                    {focused.cites && focused.cites.length > 0 ? (
                      <div className="mt-3 border-t border-border pt-2.5 text-xs text-muted-foreground">
                        <b className="text-foreground">From:</b> {focused.cites.join(" · ")}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="py-6 text-[13px] text-dim">Not written yet.</p>
                )}
              </>
            ) : (
              <p className="text-[13px] text-dim">No sections yet.</p>
            )}
          </div>
        </div>
      ) : null}
      {sections.length ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
          <span>
            {pluralize(totalWords, "word")} · {doneCount}/{sections.length} sections
            {pagesText ? ` · ${pagesText}` : ""}
          </span>
        </div>
      ) : null}
    </>
  )
}

function StructureStepBody({ product }: { product: Product }) {
  const step = product.steps[3]
  const addSection = useAddSectionMutation()
  const removeSection = useRemoveSectionMutation()
  const [newTitle, setNewTitle] = useState("")
  const canEdit = product.stage === "build" && product.cur === 3 && step.status === "review"

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = newTitle.trim()
    if (!trimmed || !canEdit) return
    addSection.mutate(
      { id: product.id, title: trimmed },
      {
        onSuccess: () => setNewTitle(""),
      }
    )
  }

  const structurePagesText = product.structure.length
    ? pagesLabel(
        (product.pageCount && product.pageCount > 0) || product.words > 0
          ? product
          : { ...product, words: product.structure.length * 550 }
      )
    : ""

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {product.structure.length
          ? `${pluralize(product.structure.length, "section")}${structurePagesText ? ` · ${structurePagesText}` : ""} — each owns a real moment the reader faces.`
          : "A table of contents where each section owns a concrete moment the reader faces."}
      </p>
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {product.structure.length ? (
        <ol className="mt-3.5 grid gap-2">
          {product.structure.map((section, idx) => (
            <li
              key={section.id || `${section.title}-${idx}`}
              className="flex items-start gap-3 rounded-xl border border-border bg-muted px-3.5 py-3"
            >
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-muted-foreground">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <b className="block text-[13.5px] text-foreground">{section.title}</b>
                {section.moment ? (
                  <small className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {section.moment}
                  </small>
                ) : null}
              </div>
              {canEdit ? (
                <button
                  type="button"
                  className={cn(protoBtn({ variant: "danger" }), "px-2 py-1 text-xs max-md:min-h-8 max-md:min-w-8 max-md:px-2.5 max-md:py-2")}
                  disabled={removeSection.isPending || product.structure.length <= 1}
                  title={
                    product.structure.length <= 1
                      ? "Keep at least one section"
                      : "Remove section"
                  }
                  onClick={() =>
                    removeSection.mutate({ id: product.id, sectionId: section.id })
                  }
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {canEdit ? (
        <form onSubmit={handleAdd} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="text"
            className={cn(fieldClass, "flex-1 py-2 text-[13px]")}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add your own section title..."
          />
          <button
            type="submit"
            className={protoBtn({ variant: "soft" })}
            disabled={addSection.isPending || !newTitle.trim()}
          >
            <Plus className="size-3.5" /> Add
          </button>
        </form>
      ) : null}
    </>
  )
}

function TypesStepBody({ product, catalog }: { product: Product; catalog: RelayCatalog }) {
  const step = product.steps[2]
  const structureStep = product.steps[3]
  const patchType = usePatchProductTypeMutation()
  // Allow pick/re-pick on Product type review, or while Structure is still waiting (no sections yet)
  const canPick =
    product.stage === "build" &&
    ((product.cur === 2 && step.status === "review") ||
      (product.cur === 3 &&
        structureStep?.status === "todo" &&
        product.structure.length === 0))
  const showCards = canPick || Boolean(product.type)

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {canPick
          ? product.type
            ? "Format selected — click another card to switch, then press Looks good, continue."
            : "Pick the format that fits your pocket and how buyers will use it."
          : product.type
            ? "Product format selected."
            : "Press Proceed to compare the six product formats with live marketplace price ranges."}
      </p>
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {showCards ? (
        <div className="mt-3.5 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {catalog.types.map((typeItem) => {
            const isChosen = product.type === typeItem.id
            const actualSections =
              isChosen && product.structure.length > 0 ? product.structure.length : undefined
            const actualPagesLabel =
              isChosen && ((product.pageCount && product.pageCount > 0) || product.structure.length > 0)
                ? pagesLabel(product) || undefined
                : undefined
            return (
              <TypeCard
                key={typeItem.id}
                typeItem={typeItem}
                suggestion={product.typePriceSuggestions?.[typeItem.id]}
                actualSections={actualSections}
                actualPagesLabel={actualPagesLabel}
                chosen={isChosen}
                canPick={canPick}
                onPick={() => {
                  if (!canPick || isChosen) return
                  patchType.mutate({ id: product.id, typeId: typeItem.id })
                }}
              />
            )
          })}
        </div>
      ) : null}
    </>
  )
}

interface TypeCardProps {
  typeItem: ProductType
  suggestion?: TypePriceSuggestion
  actualSections?: number
  actualPagesLabel?: string
  chosen: boolean
  canPick: boolean
  onPick: () => void
}

function TypeCard({
  typeItem,
  suggestion,
  actualSections,
  actualPagesLabel,
  chosen,
  canPick,
  onPick,
}: TypeCardProps) {
  const hasSuggestion = Boolean(suggestion && suggestion.price)
  const displayPrice = hasSuggestion ? suggestion!.price : "—"
  const sourceCaption = hasSuggestion
    ? suggestion!.source?.toLowerCase().includes("etsy")
      ? "Based on live Etsy listings"
      : "Estimated from live market data"
    : "Awaiting market data"

  const isActualBuild = Boolean(chosen && actualSections && actualSections > 0)
  const planCountLabel = isActualBuild
    ? pluralize(actualSections!, typeItem.unit)
    : suggestion?.sections != null && suggestion.sections > 0
      ? pluralize(suggestion.sections, typeItem.unit)
      : ""
  const planPagesLabel = actualPagesLabel || suggestion?.pages || ""
  const planParts = [planCountLabel, planPagesLabel].filter(Boolean).join(" · ")
  const planLine = planParts
    ? `${isActualBuild ? "Your build" : "Planned for your sources"}: ${planParts}`
    : null

  return (
    <button
      type="button"
      disabled={!canPick}
      onClick={onPick}
      className={cn(
        "flex flex-col justify-between rounded-xl border border-border-strong bg-muted p-4 text-left transition-colors disabled:cursor-default",
        chosen && "border-success bg-success/5",
        canPick && "cursor-pointer hover:border-primary"
      )}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b className="text-sm text-foreground">{typeItem.name}</b>
          {chosen ? (
            <span className={protoChip({ variant: "mint" })}>
              <Check className="size-3" />
              Chosen
            </span>
          ) : null}
          {suggestion?.recommended ? (
            <span className={protoChip({ variant: "sun" })}>
              <Sparkles className="size-3" />
              Best fit
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          {typeItem.desc}
        </p>
        {planLine ? (
          <p className="mt-2 text-[12px] leading-snug text-muted-foreground">
            {planLine}
          </p>
        ) : null}
        {suggestion?.scaledDown ? (
          <p className="mt-1 text-[11.5px] leading-snug text-amber-600 dark:text-amber-400">
            Scaled to your sources — add more sources for a fuller {typeItem.name}.
          </p>
        ) : null}
      </div>
      <div className="mt-3 border-t border-border pt-2.5">
        <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-dim">
          <b
            className={hasSuggestion ? "text-foreground" : "font-normal text-dim"}
            title={suggestion?.rationale ?? undefined}
          >
            {displayPrice}
          </b>
        </div>
        <small
          className="mt-1 block text-right text-[11px] text-dim"
          title={suggestion?.rationale ?? undefined}
        >
          {sourceCaption}
        </small>
      </div>
    </button>
  )
}

function formatPocketsIntro(product: Product, canPick: boolean): string {
  if (!product.pockets.length) {
    return "RelayGuy checks active Etsy listings, Google demand, and Google Trends to propose four profitable pockets."
  }
  if (canPick && product.pocket) {
    return "Pocket selected — pick another card to switch, then press Looks good, continue."
  }
  const cov = product.marketCoverage
  const suffix = canPick ? " Pick one to build." : ""
  if (!cov) {
    return `Four pockets backed by available market data and your sources.${suffix}`
  }
  const active: string[] = []
  const missing: string[] = []
  if (cov.etsy) active.push("Etsy")
  else missing.push("Etsy")
  if (cov.google) active.push("Google Search")
  else missing.push("Google Search")
  if (cov.trends) active.push("Google Trends")
  else missing.push("Google Trends")

  if (missing.length === 0) {
    return `Four pockets backed by live Etsy, Google Search, and Google Trends data.${suffix}`
  }
  const backed =
    active.length > 0
      ? `Backed by ${active.join(" and ")} data and your sources.`
      : "Backed by your sources."
  const missingText = ` ${missing.join(" and ")} ${missing.length === 1 ? "was" : "were"} not available for this run.`
  return `${backed}${missingText}${suffix}`
}

function PocketsStepBody({ product }: { product: Product }) {
  const step = product.steps[1]
  const typeStep = product.steps[2]
  const patchPocket = usePatchProductPocketMutation()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  // Allow pick/re-pick on Pockets review, or while Product type is still waiting (no type/prices yet)
  const canPick =
    product.stage === "build" &&
    ((product.cur === 1 && step.status === "review") ||
      (product.cur === 2 &&
        typeStep?.status === "todo" &&
        !product.type &&
        !product.typePriceSuggestions))

  const unavailableLines = product.marketCoverage?.unavailable ?? []

  return (
    <>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {formatPocketsIntro(product, canPick)}
      </p>
      {product.pockets.length && unavailableLines.length > 0 ? (
        <div className="mt-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
          {unavailableLines.map((line, i) => (
            <div key={`${line}-${i}`}>{line}</div>
          ))}
        </div>
      ) : null}
      {step.progress ? <ProgressLines lines={step.progress} /> : null}
      {product.pockets.length ? (
        <div className="mt-3.5 grid gap-3">
          {product.pockets.map((pocket) => {
            const key = pocket.id || pocket.h
            const isChosen =
              Boolean(product.pocket) &&
              (product.pocket?.id ? product.pocket.id === pocket.id : product.pocket?.h === pocket.h)
            const isOpen = Boolean(expanded[key])
            return (
              <PocketCard
                key={key}
                pocket={pocket}
                chosen={isChosen}
                hasAnyChosen={Boolean(product.pocket)}
                canPick={canPick}
                expanded={isOpen}
                onToggleEvidence={() =>
                  setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                onPick={() => {
                  if (!canPick || !pocket.id || isChosen) return
                  patchPocket.mutate({ id: product.id, pocketId: pocket.id })
                }}
              />
            )
          })}
        </div>
      ) : null}
    </>
  )
}

interface PocketCardProps {
  pocket: Pocket
  chosen: boolean
  hasAnyChosen: boolean
  canPick: boolean
  expanded: boolean
  onToggleEvidence: () => void
  onPick: () => void
}

function PocketCard({
  pocket,
  chosen,
  hasAnyChosen,
  canPick,
  expanded,
  onToggleEvidence,
  onPick,
}: PocketCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-strong bg-muted p-4 transition-colors",
        chosen && "border-success bg-success/5",
        canPick && "hover:border-primary"
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {pocket.rec ? (
          <span className={protoChip({ variant: "sun" })}>
            <Sparkles className="size-3" />
            Recommended
          </span>
        ) : null}
        {pocket.grounded ? (
          <span className={protoChip({ variant: "mint" })}>
            <ChipDot />
            Grounded in your sources
          </span>
        ) : null}
        {chosen ? (
          <span className={protoChip({ variant: "mint" })}>
            <Check className="size-3" />
            Chosen
          </span>
        ) : null}
        <span className="ml-auto text-xs text-muted-foreground">
          {pocket.ind} · {pocket.niche}
        </span>
      </div>

      <h4 className="mt-2.5 text-[15px] leading-snug font-semibold text-foreground">
        {pocket.h}
      </h4>

      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{pocket.prob}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-dim">{pocket.know}</p>

      <div className="mt-3 grid grid-cols-4 gap-2 max-sm:grid-cols-2">
        <ScorePill
          label="Pain"
          value={pocket.scores.pain}
          definition="How urgent and emotionally costly the buyer’s problem feels."
        />
        <ScorePill
          label="Worse"
          value={pocket.scores.worse}
          definition="How much the problem compounds if they do nothing."
        />
        <ScorePill
          label="Power"
          value={pocket.scores.power}
          definition="How willing and able buyers are to pay for a fix."
        />
        <ScorePill
          label="Speed"
          value={pocket.scores.speed}
          definition="How quickly they can see a tangible result after buying."
        />
      </div>
      <p className="mt-1.5 text-[11px] text-dim">
        Scores are 0–100 computed from available market data and your sources.
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <button
          type="button"
          className="inline-flex max-md:min-h-8 items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          onClick={onToggleEvidence}
        >
          {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          Why these scores
        </button>

        {canPick && !chosen ? (
          <button
            type="button"
            className={protoBtn({ variant: pocket.rec && !hasAnyChosen ? "sun" : "soft" })}
            onClick={onPick}
          >
            <Check className="size-3.5" /> {hasAnyChosen ? "Switch to this pocket" : "Pick this pocket"}
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div className="mt-2.5 grid gap-2 rounded-lg border border-border bg-card/70 p-3 text-xs leading-relaxed text-muted-foreground">
          {pocket.scores.painWhy ||
          pocket.scores.worseWhy ||
          pocket.scores.powerWhy ||
          pocket.scores.speedWhy ? (
            <div className="grid gap-1 border-b border-border pb-2 text-[11.5px]">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-dim">
                Why these scores ({[
                  pocket.scores.painWhy,
                  pocket.scores.worseWhy,
                  pocket.scores.powerWhy,
                  pocket.scores.speedWhy,
                ].filter(Boolean).length})
              </div>
              {pocket.scores.painWhy ? (
                <div>
                  <b className="text-foreground">Pain ({pocket.scores.pain}):</b> {pocket.scores.painWhy}
                </div>
              ) : null}
              {pocket.scores.worseWhy ? (
                <div>
                  <b className="text-foreground">Worse ({pocket.scores.worse}):</b> {pocket.scores.worseWhy}
                </div>
              ) : null}
              {pocket.scores.powerWhy ? (
                <div>
                  <b className="text-foreground">Power ({pocket.scores.power}):</b> {pocket.scores.powerWhy}
                </div>
              ) : null}
              {pocket.scores.speedWhy ? (
                <div>
                  <b className="text-foreground">Speed ({pocket.scores.speed}):</b> {pocket.scores.speedWhy}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="grid gap-1.5">
            {pocket.src.length ? (
              <div className="text-[11px] font-semibold uppercase tracking-wide text-dim">
                Evidence ({pocket.src.length})
              </div>
            ) : null}
            <ul className="grid gap-1.5">
              {pocket.src.length ? (
                pocket.src.map((line, i) => (
                  <li key={`${line}-${i}`} className="flex gap-2">
                    <span className="text-primary">•</span>
                    <span>{line}</span>
                  </li>
                ))
              ) : (
                <li className="text-dim">No evidence bullets recorded.</li>
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function ScorePill({
  label,
  value,
  definition,
}: {
  label: string
  value: number
  definition: string
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-2.5 py-2 text-center">
      <span className="block text-[11px] font-medium text-muted-foreground">{label}</span>
      <b className="text-sm font-bold text-foreground">{value}</b>
      <span className="mt-0.5 block text-[10px] leading-tight text-dim">{definition}</span>
    </div>
  )
}
