import { type ReactNode, useEffect, useState } from "react"
import { Check, ExternalLink, Pencil, RefreshCw, Zap } from "lucide-react"
import { Link, Navigate, useParams } from "react-router"
import { useQueryClient } from "@tanstack/react-query"

import { AuthGraphic, CoverArt, PosterLite } from "@/components/common/cover-art"
import { Spin } from "@/components/common/spin"
import { StageBar } from "@/components/common/stage-bar"
import { ROUTES } from "@/constants/routes"
import { ProductAccessDenied } from "@/features/products/components/product-access-denied"
import { PinGallery } from "@/features/products/components/pin-gallery"
import { ProductPageSkeleton } from "@/features/products/components/product-page-skeleton"
import { resolveBrandPalette } from "@/lib/brand-palette"
import {
  actionBarClass,
  cardClass,
  fieldClass,
  labelClass,
  linkClass,
  noteClass,
  protoBtn,
  protoChip,
} from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  productKeys,
  useProductQuery,
  usePromoteApproveMutation,
  usePromoteCancelScheduleMutation,
  usePromoteGeneratePinsMutation,
  usePromoteRedoMutation,
  usePromoteRetryFailedMutation,
  usePromoteRetryPostMutation,
  usePromoteScheduleMutation,
  usePromoteStartMutation,
  usePromoteUpdateVideoMutation,
} from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type {
  PromoPlatform,
  PromoPost,
  PromoReach,
  PromoVideo,
  PromoteState,
} from "@/shared/types/relay"
import { apiError } from "@/util/api-error"
import { money, productName } from "@/util/format"

const REACH: readonly PromoPlatform[] = ["youtube", "tiktok"]
const TITLE_MAX = 90
const CAPTION_MAX = 1500

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
]

function platformLabel(platform: string): string {
  if (platform === "youtube") return "YouTube"
  if (platform === "tiktok") return "TikTok"
  return platform
}

function formatPlatformList(platforms: readonly string[]): string {
  const names = platforms.map(platformLabel)
  if (names.length === 0) return "YouTube or TikTok"
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
}

function defaultStartDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function defaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

function formatDateOnly(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!match) return ymd
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
  )
  const parts = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""
  const weekday = get("weekday")
  const day = get("day")
  const month = get("month")
  if (weekday && day && month) return `${weekday} ${day} ${month}`
  return ymd
}

function formatScheduledFor(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const parts = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""
  const weekday = get("weekday")
  const day = get("day")
  const month = get("month")
  const hour = get("hour")
  const minute = get("minute")
  if (weekday && day && month && hour && minute) {
    return `${weekday} ${day} ${month}, ${hour}:${minute}`
  }
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

function isVideoPosted(video: PromoVideo): boolean {
  const posts = video.posts ?? []
  return (
    posts.length > 0 &&
    posts.some((p) => p.status === "posted") &&
    posts.every((p) => p.status === "posted" || p.status === "cancelled")
  )
}

function isVideoEditable(video: PromoVideo): boolean {
  if (!video.id) return false
  if (video.status === "done") return true
  if (video.status === "scheduled") {
    return !(video.posts ?? []).some((p) => p.status === "posted")
  }
  return false
}

function collectScheduledPlatforms(videos: PromoVideo[], reach: PromoReach): PromoPlatform[] {
  const seen = new Set<PromoPlatform>()
  for (const video of videos) {
    for (const p of video.platforms ?? []) {
      if (p === "youtube" || p === "tiktok") seen.add(p)
    }
    for (const post of video.posts ?? []) {
      if (post.platform === "youtube" || post.platform === "tiktok") seen.add(post.platform)
    }
  }
  if (seen.size === 0) {
    if (reach.youtube) seen.add("youtube")
    if (reach.tiktok) seen.add("tiktok")
  }
  return REACH.filter((p) => seen.has(p))
}

function statusLabel(pr: PromoteState) {
  const total = pr.total && pr.total > 0 ? pr.total : 10
  if (pr.status === "todo") return "Not started"
  if (pr.status === "gate") return "Video 1 ready"
  if (pr.status === "done") {
    if (pr.scheduled) {
      const scheduledVideos = pr.videos.filter((v) => v.status === "scheduled")
      const postedCount = scheduledVideos.filter(isVideoPosted).length
      if (postedCount > 0 && scheduledVideos.length > 0) {
        return `${postedCount}/${scheduledVideos.length} posted`
      }
      return scheduledVideos.length > 0 ? `${scheduledVideos.length} scheduled` : "Scheduled"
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
  const retryPost = usePromoteRetryPostMutation()
  const generatePins = usePromoteGeneratePinsMutation()
  const showToast = useUiStore((state) => state.showToast)
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const [retryingAssetId, setRetryingAssetId] = useState<string | null>(null)

  const promoteStatus = product?.promote?.status
  const pinsStatus = product?.promote?.pins?.status
  const hasProcessingPosts = Boolean(
    product?.promote?.videos?.some((v) => v.posts?.some((p) => p.status === "processing"))
  )
  useEffect(() => {
    const rendering = promoteStatus === "running" || pinsStatus === "running"
    if (!id || (!rendering && !hasProcessingPosts)) return
    const timer = window.setInterval(
      () => {
        void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
      },
      rendering ? 3000 : 5000
    )
    return () => window.clearInterval(timer)
  }, [id, promoteStatus, pinsStatus, hasProcessingPosts, queryClient])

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
  const reach: PromoReach = {
    youtube: pr.reach != null ? Boolean(pr.reach.youtube) : Boolean(connected.youtube),
    tiktok: pr.reach != null ? Boolean(pr.reach.tiktok) : Boolean(connected.tiktok),
  }
  const reachConnected = reach.youtube || reach.tiktok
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
    generatePins.isPending
  const pins = pr.pins ?? { total: 0, ready: 0, running: 0, status: "todo", samples: [] }
  const batchTotal = pr.total && pr.total > 0 ? pr.total : 10
  const readyCount = pr.videos.filter((v) => v.status === "done" && Boolean(v.url)).length
  const scheduledVideos = pr.videos.filter((v) => v.status === "scheduled")
  const missingCount = Math.max(0, batchTotal - pr.videos.length)

  function onStart() {
    start.mutate(id, {
      onSuccess: () =>
        showToast(
          freeEngine ? "Rendering the first Short…" : "Generating the first Short with Higgsfield…"
        ),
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

  function onRetryPost(assetId: string) {
    setRetryingAssetId(assetId)
    retryPost.mutate(
      { id, assetId },
      {
        onSuccess: () => showToast("Retry queued."),
        onError: (error) => showToast(apiError(error).message),
        onSettled: () => setRetryingAssetId(null),
      }
    )
  }

  function openScheduleDialog() {
    openModal({
      title: "Schedule Shorts",
      body: <ScheduleShortsDialog productId={id} readyCount={readyCount} reach={reach} />,
    })
  }

  function openEditDialog(video: PromoVideo) {
    if (!video.id) return
    openModal({
      title: "Edit Short",
      body: <EditPromoVideoDialog productId={id} video={video} />,
    })
  }

  function openCancelScheduleDialog() {
    openModal({
      title: "Cancel schedule",
      body: <CancelScheduleDialog productId={id} />,
    })
  }

  function openPinGallery(initialIndex?: number | null) {
    openModal({
      title: "Pin graphics",
      wide: true,
      body: (
        <PinGallery
          productId={id}
          initialPins={pins.samples}
          initialIndex={initialIndex ?? null}
        />
      ),
    })
  }

  function onGeneratePins() {
    generatePins.mutate(id, {
      onSuccess: () => showToast("Generating Pinterest pin graphics from your product pages…"),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onRegeneratePins() {
    openModal({
      title: "Make new pin graphics?",
      body: (
        <p className="text-muted-foreground">
          This replaces the {pins.ready} current graphics. Pins already posted on Pinterest stay as
          they are.
        </p>
      ),
      actions: (
        <>
          <button
            type="button"
            className={protoBtn({ variant: "ghost" })}
            onClick={closeModal}
          >
            Keep current
          </button>
          <button
            type="button"
            className={protoBtn({ variant: "soft" })}
            onClick={() => {
              closeModal()
              generatePins.mutate(
                { id, regenerate: true },
                {
                  onSuccess: () =>
                    showToast("Making new Pinterest pin graphics from your product pages…"),
                  onError: (error) => showToast(apiError(error).message),
                }
              )
            }}
          >
            Make new pin graphics
          </button>
        </>
      ),
    })
  }

  const hint = estimateHint(pr)

  const scheduleActionButton =
    readyCount >= 1 ? (
      reachComingSoon ? (
        <Link to={ROUTES.connections} className={protoBtn({ variant: "soft" })}>
          YouTube / TikTok coming soon
        </Link>
      ) : reachConnected ? (
        <button type="button" className={protoBtn()} disabled={busy} onClick={openScheduleDialog}>
          Schedule {readyCount} {readyCount === 1 ? "Short" : "Shorts"}…
        </button>
      ) : (
        <Link to={ROUTES.connections} className={protoBtn()}>
          Connect YouTube or TikTok
        </Link>
      )
    ) : null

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
            ? `${readyCount} of ${batchTotal} Shorts ready. Schedule one a day to YouTube or TikTok.`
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
        {scheduleActionButton}
      </div>
    )
  } else if (pr.scheduled) {
    const totalScheduled = scheduledVideos.length || pr.videos.length
    const postedCount = scheduledVideos.filter(isVideoPosted).length
    const hasUnpostedScheduled = scheduledVideos.some((v) => !isVideoPosted(v))
    const platforms = collectScheduledPlatforms(scheduledVideos, reach)
    action = (
      <div className={actionBarClass}>
        <span className="text-[13px] text-muted-foreground">
          Scheduled: one Short a day on {formatPlatformList(platforms)} — {postedCount}/
          {totalScheduled} posted.
        </span>
        {hasUnpostedScheduled ? (
          <button
            type="button"
            className={protoBtn({ variant: "danger" })}
            disabled={busy}
            onClick={openCancelScheduleDialog}
          >
            Cancel schedule
          </button>
        ) : (
          scheduleActionButton
        )}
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
          inside”, before/after. Scheduled to YouTube and TikTok when you connect them.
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
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(175px,1fr))] gap-3">
            {videos.map((video, index) => {
              const coverUrl =
                product.brand?.coverImageUrls?.[
                  (product.brand.cover + index) % Math.max(product.brand.coverImageUrls.length, 1)
                ] ?? product.brand?.coverImageUrls?.[product.brand.cover] ?? null
              const playable = Boolean(video.url)
              const editable = isVideoEditable(video)
              const posts = video.posts ?? []
              const retryingThis = retryPost.isPending && retryingAssetId === video.id
              return (
                <div
                  key={video.id ?? `${index}`}
                  className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
                >
                  <div
                    className="relative overflow-hidden bg-muted"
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
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <p
                        className="line-clamp-2 text-[12px] leading-snug font-semibold text-foreground"
                        title={video.title}
                      >
                        {video.title || `Short ${index + 1}`}
                      </p>
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => openEditDialog(video)}
                          className="inline-flex max-md:min-h-8 shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-md:px-2 max-md:py-2"
                          title="Edit title and caption"
                        >
                          <Pencil className="size-3" />
                          Edit
                        </button>
                      ) : null}
                    </div>
                    {video.scheduledFor ? (
                      <p className="text-[11px] text-muted-foreground">
                        {formatScheduledFor(video.scheduledFor)}
                      </p>
                    ) : null}
                    {posts.length > 0 ? (
                      <div className="mt-0.5 flex flex-col gap-1.5">
                        {posts.map((post) => (
                          <PromoPostChipRow
                            key={post.platform}
                            post={post}
                            canRetry={Boolean(video.id)}
                            retrying={retryingThis}
                            onRetry={() => {
                              if (video.id) onRetryPost(video.id)
                            }}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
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
            <span className={protoChip({ variant: pins.ready > 0 && pins.status !== "running" ? "mint" : "sun" })}>
              {pins.status === "running"
                ? "Generating"
                : pins.ready > 0
                  ? `${pins.ready} ready`
                  : pinterestOn
                    ? "Pending"
                    : "Off"}
            </span>
          </div>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {pins.status === "running" && pins.ready > 0
              ? "Making new pin graphics from your pages, covers and steps, in your brand colours. The current ones stay in use until the new ones are ready."
              : pins.status === "running"
                ? "Generating 40 Pinterest pin graphics from your product pages…"
                : pins.ready > 0
                  ? `${pins.ready} vertical pins made from your pages, covers and steps, in your brand colours.`
                  : pinterestOn
                    ? "Pinterest is on in Distribute. Generate 40 pin graphics from your product pages."
                    : "40 pins, generated automatically when you turn Pinterest on in Distribute."}
          </p>
          {pins.samples.length > 0 ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {pins.samples.slice(0, 6).map((pin, index) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => openPinGallery(index)}
                  aria-label={`View ${pin.title} large`}
                  className="overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  style={{ aspectRatio: "2 / 3" }}
                  title={pin.title}
                >
                  <AuthGraphic
                    imageUrl={pin.url}
                    alt={pin.title}
                    className="h-full w-full object-cover"
                    showSkeleton
                  />
                </button>
              ))}
            </div>
          ) : null}
          {pins.ready > 0 ? (
            <button
              type="button"
              className={cn(protoBtn({ variant: "soft" }), "mt-3")}
              onClick={() => openPinGallery()}
            >
              View all {pins.ready}
            </button>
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
          ) : pinterestOn && pins.ready > 0 && pins.status !== "running" ? (
            <button
              type="button"
              className={cn(protoBtn({ variant: "soft" }), "mt-3")}
              disabled={busy}
              onClick={onRegeneratePins}
            >
              {generatePins.isPending ? <Spin /> : null}
              Make new pin graphics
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

function PromoPostChipRow({
  post,
  canRetry,
  retrying,
  onRetry,
}: {
  post: PromoPost
  canRetry: boolean
  retrying: boolean
  onRetry: () => void
}) {
  const label = platformLabel(post.platform)
  const retryButton = canRetry ? (
    <button
      type="button"
      disabled={retrying}
      onClick={onRetry}
      className="inline-flex max-md:min-h-8 items-center gap-1 rounded border border-border-strong px-1.5 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50 max-md:px-2 max-md:py-2"
    >
      {retrying ? <Spin /> : <RefreshCw className="size-2.5" />}
      Retry
    </button>
  ) : null

  if (post.status === "posted") {
    const isPrivate = post.platform === "tiktok" && post.privacy === "SELF_ONLY"
    const linkComingSoon =
      post.platform === "tiktok" && Boolean(post.privacy) && post.privacy !== "SELF_ONLY" && !post.url
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(protoChip({ variant: "mint" }), "px-2 py-0.5 text-[11px]")}
          title={
            isPrivate
              ? "Only the connected TikTok account can see this. In TikTok, open Profile, then the lock tab."
              : undefined
          }
        >
          {label} · Posted{isPrivate ? " (private)" : ""}
        </span>
        {post.url ? (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
          >
            View
            <ExternalLink className="size-2.5" />
          </a>
        ) : null}
        {linkComingSoon ? (
          <span
            className="text-[11px] text-muted-foreground"
            title="TikTok shares the link after it has checked the video. This can take a few hours."
          >
            Link coming soon
          </span>
        ) : null}
      </div>
    )
  }

  if (post.status === "processing") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn(protoChip({ variant: "sun" }), "px-2 py-0.5 text-[11px]")}>
          <Spin />
          {label} · Processing
        </span>
      </div>
    )
  }

  if (post.status === "scheduled") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn(protoChip(), "px-2 py-0.5 text-[11px]")}>
          {label} · Scheduled
        </span>
      </div>
    )
  }

  if (post.status === "failed") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(protoChip({ variant: "coral" }), "px-2 py-0.5 text-[11px]")}
          title={post.error || "Post failed"}
        >
          {label} · Failed
        </span>
        {retryButton}
      </div>
    )
  }

  if (post.status === "reconnect") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          to={ROUTES.connections}
          className={cn(protoChip({ variant: "sun" }), "px-2 py-0.5 text-[11px] hover:underline")}
          title={post.error || "Reconnect your account"}
        >
          {label} · Reconnect
        </Link>
        {retryButton}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={cn(protoChip({ variant: "outline" }), "px-2 py-0.5 text-[11px]")}>
        {label} · Cancelled
      </span>
    </div>
  )
}

function ScheduleShortsDialog({
  productId,
  readyCount,
  reach,
}: {
  productId: string
  readyCount: number
  reach: PromoReach
}) {
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const schedule = usePromoteScheduleMutation()

  const browserTz = defaultTimezone()
  const timezoneOptions = COMMON_TIMEZONES.includes(browserTz)
    ? COMMON_TIMEZONES
    : [browserTz, ...COMMON_TIMEZONES]

  const [selected, setSelected] = useState<PromoPlatform[]>(() =>
    REACH.filter((p) => reach[p])
  )
  const [startDate, setStartDate] = useState<string>(() => defaultStartDate())
  const [time, setTime] = useState<string>("18:00")
  const [timezone, setTimezone] = useState<string>(browserTz)
  const [error, setError] = useState<string>("")

  function togglePlatform(platform: PromoPlatform) {
    setError("")
    setSelected((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    )
  }

  const orderedSelected = REACH.filter((p) => selected.includes(p))

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (orderedSelected.length === 0) {
      setError("Select at least one connected platform.")
      return
    }
    if (!startDate || !time) {
      setError("Pick a start date and time.")
      return
    }
    schedule.mutate(
      {
        id: productId,
        platforms: orderedSelected,
        startDate,
        time,
        timezone,
      },
      {
        onSuccess: (updated) => {
          const n =
            updated?.promote?.videos?.filter((v) => v.status === "scheduled").length || readyCount
          closeModal()
          showToast(
            `Scheduled: one Short a day for ${n} ${n === 1 ? "day" : "days"} on ${formatPlatformList(orderedSelected)}.`
          )
        },
        onError: (err) => {
          showToast(apiError(err).message)
        },
      }
    )
  }

  return (
    <form className="mt-3 grid gap-3.5" onSubmit={onSubmit}>
      <div>
        <span className={labelClass}>Platforms</span>
        <div className="grid gap-2">
          {REACH.map((platform) => {
            const isConnected = reach[platform]
            const isChecked = selected.includes(platform)
            return (
              <div
                key={platform}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5",
                  isChecked && isConnected && "border-primary bg-primary/5"
                )}
              >
                <label
                  className={cn(
                    "flex flex-1 items-center gap-2.5 text-[13.5px] font-semibold",
                    isConnected ? "cursor-pointer text-foreground" : "text-muted-foreground"
                  )}
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={isConnected && isChecked}
                    disabled={!isConnected || schedule.isPending}
                    onChange={() => togglePlatform(platform)}
                  />
                  <span>{platformLabel(platform)}</span>
                </label>
                {isConnected ? (
                  <span className={cn(protoChip({ variant: "mint" }), "px-2 py-0.5 text-[11px]")}>
                    Connected
                  </span>
                ) : (
                  <Link
                    to={ROUTES.connections}
                    onClick={closeModal}
                    className={cn(linkClass, "text-[12.5px] hover:underline")}
                  >
                    Connect
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <div>
          <label className={labelClass} htmlFor="promote-start-date">
            Start date
          </label>
          <input
            id="promote-start-date"
            type="date"
            className={fieldClass}
            value={startDate}
            disabled={schedule.isPending}
            onChange={(e) => {
              setStartDate(e.target.value)
              setError("")
            }}
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="promote-start-time">
            Time
          </label>
          <input
            id="promote-start-time"
            type="time"
            className={fieldClass}
            value={time}
            disabled={schedule.isPending}
            onChange={(e) => {
              setTime(e.target.value)
              setError("")
            }}
            required
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="promote-timezone">
          Time zone
        </label>
        <select
          id="promote-timezone"
          className={fieldClass}
          value={timezone}
          disabled={schedule.isPending}
          onChange={(e) => setTimezone(e.target.value)}
        >
          {timezoneOptions.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      <div className={noteClass}>
        <span>
          {orderedSelected.length > 0
            ? `One Short a day from ${formatDateOnly(startDate)} at ${time || "18:00"} (${timezone}) — ${readyCount} ${readyCount === 1 ? "day" : "days"}, on ${formatPlatformList(orderedSelected)}.`
            : "Select at least one connected platform to schedule."}
        </span>
      </div>

      <p className="text-[12px] leading-relaxed text-muted-foreground">
        Shorts post publicly on TikTok when your account allows it, otherwise as private. YouTube
        may keep uploads private until Google's review.
      </p>

      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-1 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          className={protoBtn({ variant: "ghost" })}
          disabled={schedule.isPending}
          onClick={closeModal}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={protoBtn()}
          disabled={schedule.isPending || orderedSelected.length === 0 || !startDate || !time}
        >
          {schedule.isPending ? <Spin /> : null}
          Schedule {readyCount} {readyCount === 1 ? "Short" : "Shorts"}
        </button>
      </div>
    </form>
  )
}

function EditPromoVideoDialog({
  productId,
  video,
}: {
  productId: string
  video: PromoVideo
}) {
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const updateVideo = usePromoteUpdateVideoMutation()

  const [title, setTitle] = useState(video.title ?? "")
  const [caption, setCaption] = useState(video.caption ?? "")
  const [error, setError] = useState("")

  const trimmedTitle = title.trim()

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!video.id) return
    if (trimmedTitle.length === 0 || trimmedTitle.length > TITLE_MAX) {
      setError(`Title must be between 1 and ${TITLE_MAX} characters.`)
      return
    }
    if (caption.trim().length > CAPTION_MAX) {
      setError(`Caption must be ${CAPTION_MAX} characters or fewer.`)
      return
    }
    updateVideo.mutate(
      {
        id: productId,
        assetId: video.id,
        title: trimmedTitle,
        caption: caption.trim(),
      },
      {
        onSuccess: () => {
          closeModal()
          showToast("Saved")
        },
        onError: (err) => {
          showToast(apiError(err).message)
        },
      }
    )
  }

  return (
    <form className="mt-3 grid gap-3.5" onSubmit={onSubmit}>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label className={cn(labelClass, "mb-0")} htmlFor="promo-video-title">
            Title
          </label>
          <span className="text-[12px] text-muted-foreground">
            {title.length}/{TITLE_MAX}
          </span>
        </div>
        <input
          id="promo-video-title"
          type="text"
          className={fieldClass}
          value={title}
          maxLength={TITLE_MAX}
          disabled={updateVideo.isPending}
          onChange={(e) => {
            setTitle(e.target.value)
            setError("")
          }}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label className={cn(labelClass, "mb-0")} htmlFor="promo-video-caption">
            Caption
          </label>
          <span className="text-[12px] text-muted-foreground">
            {caption.length}/{CAPTION_MAX}
          </span>
        </div>
        <textarea
          id="promo-video-caption"
          rows={5}
          className={cn(fieldClass, "resize-y")}
          value={caption}
          maxLength={CAPTION_MAX}
          disabled={updateVideo.isPending}
          onChange={(e) => {
            setCaption(e.target.value)
            setError("")
          }}
        />
        <p className="mt-1.5 text-[12px] text-muted-foreground">
          We add hashtags, plus your Whop link on YouTube or &quot;Link in bio&quot; on TikTok.
        </p>
      </div>

      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-1 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          className={protoBtn({ variant: "ghost" })}
          disabled={updateVideo.isPending}
          onClick={closeModal}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={protoBtn()}
          disabled={updateVideo.isPending || trimmedTitle.length === 0}
        >
          {updateVideo.isPending ? <Spin /> : null}
          Save
        </button>
      </div>
    </form>
  )
}

function CancelScheduleDialog({ productId }: { productId: string }) {
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const cancelSchedule = usePromoteCancelScheduleMutation()

  function onConfirm() {
    cancelSchedule.mutate(productId, {
      onSuccess: () => {
        closeModal()
        showToast("Schedule cancelled.")
      },
      onError: (err) => {
        showToast(apiError(err).message)
      },
    })
  }

  return (
    <div className="mt-3 grid gap-4">
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        Cancel the Shorts that haven't posted yet? Already-posted Shorts stay up.
      </p>
      <div className="flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          className={protoBtn({ variant: "ghost" })}
          disabled={cancelSchedule.isPending}
          onClick={closeModal}
        >
          Keep schedule
        </button>
        <button
          type="button"
          className={protoBtn({ variant: "danger" })}
          disabled={cancelSchedule.isPending}
          onClick={onConfirm}
        >
          {cancelSchedule.isPending ? <Spin /> : null}
          Cancel schedule
        </button>
      </div>
    </div>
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
              className="inline-flex max-md:min-h-8 items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/25 max-md:py-2"
            >
              <RefreshCw className="size-3" />
              Retry
            </button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-md:min-h-8 items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/25 max-md:py-2"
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
