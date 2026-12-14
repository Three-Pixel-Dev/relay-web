import { type ReactNode, useEffect, useState } from "react"
import { Check, ExternalLink, RefreshCw, Zap } from "lucide-react"
import { Link, Navigate, useParams } from "react-router"
import { useQueryClient } from "@tanstack/react-query"

import { AuthGraphic, CoverArt, PosterLite } from "@/components/common/cover-art"
import { Spin } from "@/components/common/spin"
import { StageBar } from "@/components/common/stage-bar"
import { ROUTES } from "@/constants/routes"
import { ProductAccessDenied } from "@/features/products/components/product-access-denied"
import { ProductPageSkeleton } from "@/features/products/components/product-page-skeleton"
import { resolveBrandPalette } from "@/lib/brand-palette"
import { actionBarClass, cardClass, noteClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  productKeys,
  useProductQuery,
  usePromoteApproveMutation,
  usePromoteGeneratePinsMutation,
  usePromoteRedoMutation,
  usePromoteRetryFailedMutation,
  usePromoteScheduleMutation,
  usePromoteStartMutation,
} from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { PromoteState } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"
import { money, productName } from "@/util/format"

const REACH = ["youtube", "tiktok", "instagram"] as const

function statusLabel(pr: PromoteState) {
  const total = pr.total && pr.total > 0 ? pr.total : 10
  if (pr.status === "todo") return "Not started"
  if (pr.status === "gate") return "Video 1 ready"
  if (pr.status === "done") {
    if (pr.scheduled) {
      const scheduledCount = pr.videos.filter((v) => v.status === "scheduled").length
      return scheduledCount > 0 ? `${scheduledCount} scheduled` : "Scheduled"
    }
    const readyCount = pr.videos.filter((v) => v.status === "done" && Boolean(v.url)).length
    return `${readyCount} of ${total} ready`
  }
  if (pr.status === "running") return "Working"
  return "Working"
}

function isFreeEngine(pr: PromoteState) {
  if (pr.requiresHiggsfield === true) return false
  return true
}

function estimateHint(pr: PromoteState) {
  const free = isFreeEngine(pr)
  if (free) {
    if (pr.status === "todo") {
      return "10 flip-through Shorts from your pages, rendered free on RelayGuy. First one stops for approval."
    }
    if (pr.status === "gate") {
      return "Approve the look and RelayGuy makes the other 9 the same way — free."
    }
    return null
  }
  const total = pr.estimateUsd ?? 7
  const next = pr.nextSpendUsd
  if (pr.status === "todo") {
    return `10 flip-through Shorts from the pages, first one stops for approval. About ${money(total)} in video.`
  }
  if (pr.status === "gate" && next != null) {
    return `Approve the look and RelayGuy makes the other 9 the same way. About ${money(next)} more.`
  }
  return null
}

export function PromotePage() {
  const { id = "" } = useParams()
  const queryClient = useQueryClient()
  const { data: product, isLoading } = useProductQuery(id)
  const { data: catalog } = useCatalogQuery()
  const { data: workspace } = useWorkspaceQuery()
  const start = usePromoteStartMutation()
  const approve = usePromoteApproveMutation()
  const redo = usePromoteRedoMutation()
  const retryFailed = usePromoteRetryFailedMutation()
  const schedule = usePromoteScheduleMutation()
  const generatePins = usePromoteGeneratePinsMutation()
  const showToast = useUiStore((state) => state.showToast)

  const promoteStatus = product?.promote?.status
  const pinsStatus = product?.promote?.pins?.status
  useEffect(() => {
    if (!id || (promoteStatus !== "running" && pinsStatus !== "running")) return
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
    }, 3000)
    return () => window.clearInterval(timer)
  }, [id, promoteStatus, pinsStatus, queryClient])

  if (isLoading || !catalog) return <ProductPageSkeleton />
  if (!product) return <ProductAccessDenied />

  const built = product.stage !== "build" && product.stage !== "paused"
  const isPublished = Object.keys(product.publish?.live ?? {}).length > 0
  const unlocked = built && (product.stage === "distribute" || isPublished)
  if (!unlocked) {
    return <Navigate to={ROUTES.publish(product.id)} replace />
  }

  const pr = product.promote ?? { videos: [], status: "todo", scheduled: false }
  const freeEngine = isFreeEngine(pr)
  const connected = workspace?.services ?? {}
  const higgsfield = catalog.services.find((s) => s.id === "higgsfield")
  const higgsfieldComingSoon = Boolean(higgsfield?.comingSoon)
  const higgsfieldConnected = Boolean(connected.higgsfield)
  const reachConnected = REACH.some((s) => connected[s])
  const reachComingSoon = REACH.every((s) => {
    const svc = catalog.services.find((x) => x.id === s)
    return Boolean(svc?.comingSoon)
  })
  const pinterestOn = Boolean(product.distribute?.pinterest?.on)
  const palette = product.brand ? resolveBrandPalette(product.brand, catalog.palettes) : null
  const busy =
    start.isPending ||
    approve.isPending ||
    redo.isPending ||
    retryFailed.isPending ||
    schedule.isPending ||
    generatePins.isPending
  const pins = pr.pins ?? { total: 0, ready: 0, running: 0, status: "todo", samples: [] }
  const batchTotal = pr.total && pr.total > 0 ? pr.total : 10
  const readyCount = pr.videos.filter((v) => v.status === "done" && Boolean(v.url)).length
  const scheduledCount = pr.videos.filter((v) => v.status === "scheduled").length
  const missingCount = Math.max(0, batchTotal - pr.videos.length)

  function onStart() {
    start.mutate(id, {
      onSuccess: () =>
        showToast(freeEngine ? "Rendering the first Short…" : "Generating the first Short with Higgsfield…"),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onApprove() {
    approve.mutate(id, {
      onSuccess: () =>
        showToast(freeEngine ? "Rendering the other 9…" : "Making the other 9 with Higgsfield…"),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onRedo() {
    redo.mutate(id, {
      onSuccess: () => showToast("Regenerating the first video…"),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onRetryFailed() {
    const count = missingCount
    retryFailed.mutate(id, {
      onSuccess: () => {
        showToast(`Retrying ${count} ${count === 1 ? "Short" : "Shorts"}…`)
        void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
      },
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onSchedule() {
    const count = readyCount
    schedule.mutate(id, {
      onSuccess: (updated) => {
        const n =
          updated?.promote?.videos?.filter((v) => v.status === "scheduled").length || count
        showToast(
          `Scheduled: one Short a day for ${n} ${n === 1 ? "day" : "days"} to your connected accounts.`
        )
      },
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onGeneratePins() {
    generatePins.mutate(id, {
      onSuccess: () => showToast("Generating Pinterest pin graphics from your product pages…"),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  const hint = estimateHint(pr)

  let action: ReactNode = null
  if (pr.status === "todo") {
    action = (
      <div className={actionBarClass}>
        <span className="text-[13px] text-muted-foreground">
          {hint ?? "10 flip-through Shorts from the pages, first one stops for approval."}
        </span>
        {freeEngine ? (
          <button type="button" className={protoBtn()} disabled={busy} onClick={onStart}>
            {start.isPending ? <Spin /> : <Zap className="size-4" />}
            Make the first video
          </button>
        ) : higgsfieldComingSoon ? (
          <Link to={ROUTES.connections} className={protoBtn()}>
            Higgsfield coming soon — Connections
          </Link>
        ) : higgsfieldConnected ? (
          <button type="button" className={protoBtn()} disabled={busy} onClick={onStart}>
            {start.isPending ? <Spin /> : <Zap className="size-4" />}
            Make the first video
          </button>
        ) : (
          <Link to={ROUTES.connections} className={protoBtn()}>
            Add Higgsfield key
          </Link>
        )}
      </div>
    )
  } else if (pr.status === "running") {
    const doneCount = pr.videos.filter((v) => v.status === "done" || v.status === "review").length
    action = (
      <div className={actionBarClass}>
        <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          <Spin /> {freeEngine ? "Rendering flip-through Shorts" : "Generating with Higgsfield"}
          {pr.videos.length > 1 ? ` (${doneCount}/${pr.videos.length})` : ""}…
        </span>
      </div>
    )
  } else if (pr.status === "gate") {
    action = (
      <div className={actionBarClass}>
        <span className="text-[13px] text-muted-foreground">
          {hint ?? "Approve the look and RelayGuy makes the other 9 the same way."}
        </span>
        <button type="button" className={protoBtn({ variant: "ghost" })} disabled={busy} onClick={onRedo}>
          {redo.isPending ? <Spin /> : null}
          Regenerate
        </button>
        <button type="button" className={protoBtn({ variant: "mint" })} disabled={busy} onClick={onApprove}>
          {approve.isPending ? <Spin /> : <Check className="size-4" />}
          Looks right, make the rest
        </button>
      </div>
    )
  } else if (pr.status === "done" && !pr.scheduled) {
    action = (
      <div className={actionBarClass}>
        <span className="text-[13px] text-muted-foreground">
          {missingCount === 0
            ? `${readyCount} of ${batchTotal} Shorts ready. Schedule one a day where you're connected.`
            : `${readyCount} of ${batchTotal} Shorts ready · ${missingCount} failed.`}
        </span>
        {missingCount > 0 ? (
          <button
            type="button"
            className={protoBtn({ variant: "soft" })}
            disabled={busy}
            onClick={onRetryFailed}
          >
            {retryFailed.isPending ? <Spin /> : <RefreshCw className="size-4" />}
            Retry {missingCount} failed
          </button>
        ) : null}
        {readyCount >= 1 ? (
          reachComingSoon ? (
            <Link to={ROUTES.connections} className={protoBtn({ variant: "soft" })}>
              YouTube / TikTok / Instagram coming soon
            </Link>
          ) : reachConnected ? (
            <button type="button" className={protoBtn()} disabled={busy} onClick={onSchedule}>
              {schedule.isPending ? <Spin /> : null}
              Schedule {readyCount} {readyCount === 1 ? "day" : "days"}
            </button>
          ) : (
            <Link to={ROUTES.connections} className={protoBtn()}>
              Connect a reach account
            </Link>
          )
        ) : null}
      </div>
    )
  } else if (pr.scheduled) {
    const count = scheduledCount || pr.videos.length
    action = (
      <div className={actionBarClass}>
        <span className="text-[13px] text-muted-foreground">
          Scheduled one Short a day for {count} {count === 1 ? "day" : "days"} to your connected
          YouTube / TikTok / Instagram accounts.
        </span>
      </div>
    )
  }

  const videos = pr.videos.slice(0, 10)

  return (
    <>
      <StageBar product={product} />
      <div className="mb-[18px]">
        <p className="text-[13px] text-muted-foreground">{product.brand?.title || productName(product)}</p>
        <h1 className="text-[30px]">Promote</h1>
        <p className="mt-1.5 max-w-[60ch] text-[13.5px] leading-relaxed text-muted-foreground">
          Short videos and graphics made from the product itself: page flip-throughs, “3 things
          inside”, before/after. Scheduled to the accounts you connect.
        </p>
      </div>

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3>Flip-through Shorts</h3>
            <span className={protoChip({ variant: "outline" })}>
              {pr.groundingSummary ? `Using ${pr.groundingSummary}` : "Using cover + 3 pages"}
            </span>
          </div>
          <span className={protoChip({ variant: pr.status === "done" || pr.scheduled ? "mint" : "sun" })}>
            {statusLabel(pr)}
          </span>
        </div>
        {pr.lastError ? (
          <div className={`${noteClass} mt-3`}>Last generation issue: {pr.lastError}</div>
        ) : null}
        {videos.length ? (
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5">
            {videos.map((video, index) => {
              const coverUrl =
                product.brand?.coverImageUrls?.[
                  (product.brand.cover + index) % Math.max(product.brand.coverImageUrls.length, 1)
                ] ?? product.brand?.coverImageUrls?.[product.brand.cover] ?? null
              const playable = Boolean(video.url)
              return (
                <div
                  key={`${video.title}-${index}`}
                  className="relative overflow-hidden rounded-xl border border-border bg-muted"
                  style={{ aspectRatio: "9 / 16" }}
                >
                  {playable ? (
                    <PromoVideoPlayer
                      key={video.url!}
                      url={video.url!}
                      title={video.title}
                      posterFallback={
                        product.brand && palette ? (
                          <CoverArt
                            palette={palette}
                            variant={(product.brand.cover + index) % 3}
                            title={video.title}
                            imageUrl={coverUrl}
                          />
                        ) : (
                          <PosterLite />
                        )
                      }
                    />
                  ) : product.brand && palette ? (
                    <CoverArt
                      palette={palette}
                      variant={(product.brand.cover + index) % 3}
                      title={video.title}
                      imageUrl={coverUrl}
                    />
                  ) : (
                    <PosterLite />
                  )}
                  {video.status === "running" ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <Spin />
                    </span>
                  ) : null}
                  <span className="pointer-events-none absolute top-2 right-2 rounded bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    {video.dur || "0:20"}
                  </span>
                  {video.status === "review" ? (
                    <span
                      className={cn(
                        protoChip({ variant: "sun" }),
                        "pointer-events-none absolute top-2 left-2 bg-primary/90 text-primary-foreground"
                      )}
                    >
                      Approve?
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-muted-foreground">
            Nothing yet. The first video uses your cover and three pages, 9:16, 20 seconds, captions
            on.
          </p>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-3.5 max-md:grid-cols-1">
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <h3>Pin graphics</h3>
            <span className={protoChip({ variant: pins.ready > 0 ? "mint" : "sun" })}>
              {pins.ready > 0
                ? `${pins.ready} ready`
                : pins.status === "running"
                  ? "Generating"
                  : pinterestOn
                    ? "Pending"
                    : "Off"}
            </span>
          </div>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {pins.ready > 0
              ? `${pins.ready} vertical 2:3 pin graphics generated from your product pages.`
              : pins.status === "running"
                ? "Generating 40 Pinterest pin graphics from your product pages…"
                : pinterestOn
                  ? "Pinterest is on in Distribute. Generate 40 pin graphics from your product pages."
                  : "40 pins, generated automatically when you turn Pinterest on in Distribute."}
          </p>
          {pins.samples.length > 0 ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {pins.samples.slice(0, 6).map((pin) => (
                <div
                  key={pin.id}
                  className="overflow-hidden rounded-lg border border-border bg-muted"
                  style={{ aspectRatio: "2 / 3" }}
                  title={pin.title}
                >
                  <AuthGraphic
                    imageUrl={pin.url}
                    alt={pin.title}
                    className="h-full w-full object-cover"
                    showSkeleton
                  />
                </div>
              ))}
            </div>
          ) : null}
          {!pinterestOn ? (
            <Link to={ROUTES.distribute(product.id)} className={cn(protoBtn({ variant: "soft" }), "mt-3")}>
              Open Distribute
            </Link>
          ) : pins.total === 0 ? (
            <button
              type="button"
              className={cn(protoBtn({ variant: "soft" }), "mt-3")}
              disabled={busy}
              onClick={onGeneratePins}
            >
              {generatePins.isPending ? <Spin /> : null}
              Generate pin graphics
            </button>
          ) : null}
        </div>
        <div className={cardClass}>
          <h3>Cover variants</h3>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Three brand covers for A/B tests on listings and ads.
          </p>
          <div className="mt-3 flex gap-2">
            {[0, 1, 2].map((variant) => {
              const url = product.brand?.coverImageUrls?.[variant] ?? null
              return (
                <div
                  key={variant}
                  className="w-[72px] overflow-hidden rounded-lg border border-border bg-muted"
                  style={{ aspectRatio: "3 / 4" }}
                >
                  {product.brand && palette ? (
                    <CoverArt
                      palette={palette}
                      variant={variant}
                      title={product.brand.title || productName(product)}
                      imageUrl={url}
                    />
                  ) : (
                    <PosterLite />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {action}

      <p className="mt-3 text-[12.5px] text-muted-foreground">
        Shorts are made on RelayGuy's servers from your book pages — free, no video credits or API
        keys needed.
      </p>
    </>
  )
}

function PromoVideoPlayer({
  url,
  title,
  posterFallback,
}: {
  url: string
  title: string
  posterFallback: ReactNode
}) {
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  if (failed) {
    return (
      <div className="relative h-full w-full">
        <div className="h-full w-full opacity-45">{posterFallback}</div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/65 p-2 text-center text-white">
          <p className="text-[11px] leading-snug font-medium">Preview unavailable in this browser</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFailed(false)
                setAttempt((n) => n + 1)
              }}
              className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/25"
            >
              <RefreshCw className="size-3" />
              Retry
            </button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/25"
            >
              <ExternalLink className="size-3" />
              Open
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <video
      key={`${url}-${attempt}`}
      className="h-full w-full object-cover"
      aria-label={title || "Promo video"}
      muted
      playsInline
      controls
      preload="metadata"
      onError={() => setFailed(true)}
    >
      <source src={url} type="video/mp4" />
    </video>
  )
}
