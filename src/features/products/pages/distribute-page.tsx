import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Check } from "lucide-react"
import { Link, Navigate, useParams } from "react-router"

import { ChipDot, Spin } from "@/components/common/spin"
import { StageBar } from "@/components/common/stage-bar"
import { ROUTES } from "@/constants/routes"
import { ProductAccessDenied } from "@/features/products/components/product-access-denied"
import { ProductPageSkeleton } from "@/features/products/components/product-page-skeleton"
import { openSeoTurnOnDialog, type SeoCustomTitles } from "@/features/products/components/seo-turn-on-dialog"
import { cardClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  productKeys,
  useDistributeChannelOffMutation,
  useDistributeChannelOnMutation,
  useDistributeWeekMutation,
  useProductQuery,
} from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type {
  ChannelCatalogItem,
  ChannelState,
  ConnectionState,
  Product,
  ServiceCatalogItem,
  TitleInterest,
} from "@/shared/types/relay"
import { apiError } from "@/util/api-error"
import { productName, saleMoneyLabel } from "@/util/format"

type ChannelGate =
  | { kind: "ok" }
  | { kind: "connect"; serviceId: string; name: string }
  | { kind: "comingSoon"; serviceId: string; name: string }

const EMPTY_METRICS = { sales: 0, revenue: 0, leads: 0, visits: 0 }

function resolveChannelGate(
  channel: ChannelCatalogItem,
  services: ServiceCatalogItem[],
  connected: Record<string, ConnectionState | undefined>
): ChannelGate {
  for (const need of channel.needs) {
    if (connected[need]) continue
    const service = services.find((s) => s.id === need)
    const name = service?.name ?? need
    if (service?.comingSoon) {
      return { kind: "comingSoon", serviceId: need, name }
    }
    return { kind: "connect", serviceId: need, name }
  }
  return { kind: "ok" }
}

function bestChannelLabel(
  product: Product,
  channels: ChannelCatalogItem[]
): string {
  const ranked = Object.entries(product.distribute ?? {})
    .filter(([, state]) => state?.on)
    .sort((a, b) => (b[1].clicks ?? 0) - (a[1].clicks ?? 0))
  const top = ranked[0]
  if (!top) return "—"
  return channels.find((c) => c.id === top[0])?.name ?? top[0]
}

function channelStatusNote(state: ChannelState) {
  if (state.note?.trim()) {
    return state.note.trim()
  }
  if (state.week && state.week > 0) {
    return `Week ${state.week} approved. Numbers appear when platforms report them.`
  }
  return "Set up. Numbers appear after the first weekly batch."
}

export function DistributePage() {
  const { id = "" } = useParams()
  const queryClient = useQueryClient()
  const { data: product, isLoading } = useProductQuery(id)
  const seo = product?.distribute?.seo
  const waitingForTrends = Boolean(
    seo?.on &&
      (seo.titleAInterest?.status === "PENDING" || seo.titleBInterest?.status === "PENDING")
  )

  useEffect(() => {
    if (!id || !waitingForTrends) return
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
    }, 4000)
    return () => window.clearInterval(timer)
  }, [id, waitingForTrends, queryClient])

  const { data: catalog } = useCatalogQuery()
  const { data: workspace } = useWorkspaceQuery()
  const turnOn = useDistributeChannelOnMutation()
  const turnOff = useDistributeChannelOffMutation()
  const approveWeek = useDistributeWeekMutation()
  const showToast = useUiStore((state) => state.showToast)
  const [channelErrors, setChannelErrors] = useState<Record<string, string>>({})

  if (isLoading || !catalog) return <ProductPageSkeleton />
  if (!product) return <ProductAccessDenied />

  const built = product.stage !== "build" && product.stage !== "paused"
  const isPublished = Object.keys(product.publish?.live ?? {}).length > 0
  const unlocked = built && (product.stage === "distribute" || isPublished)
  if (!unlocked) {
    return <Navigate to={ROUTES.publish(product.id)} replace />
  }

  const channels = catalog.channels
  const connected = workspace?.services ?? {}
  const anyOn = Object.values(product.distribute ?? {}).some((c) => c?.on)
  const busy =
    turnOn.isPending || turnOff.isPending || approveWeek.isPending
  // Approval is weekly; a channel without a date is still open for this week.
  const openAt = Object.values(product.distribute ?? {})
    .filter((c) => c?.on)
    .map((c) => (c.nextApproveAt ? Date.parse(c.nextApproveAt) : 0))
  const nextApproval = openAt.length && openAt.every(Boolean) ? new Date(Math.min(...openAt)) : null
  const pendingChannel =
    turnOn.isPending && turnOn.variables
      ? turnOn.variables.channel
      : turnOff.isPending && turnOff.variables
        ? turnOff.variables.channel
        : null

  function clearChannelError(channelId: string) {
    setChannelErrors((prev) => {
      if (!(channelId in prev)) return prev
      const next = { ...prev }
      delete next[channelId]
      return next
    })
  }

  function handleOn(channelId: string, titles?: SeoCustomTitles) {
    clearChannelError(channelId)
    turnOn.mutate(
      { id, channel: channelId, titleA: titles?.titleA, titleB: titles?.titleB },
      {
        onSuccess: () => {
          clearChannelError(channelId)
          const name = channels.find((c) => c.id === channelId)?.name ?? channelId
          showToast(`${name} is on.`)
        },
        onError: (error) => {
          const message = apiError(error).message
          setChannelErrors((prev) => ({ ...prev, [channelId]: message }))
          showToast(message)
        },
      }
    )
  }

  function handleOff(channelId: string) {
    clearChannelError(channelId)
    turnOff.mutate(
      { id, channel: channelId },
      {
        onSuccess: () => showToast("Channel turned off."),
        onError: (error) => {
          const message = apiError(error).message
          setChannelErrors((prev) => ({ ...prev, [channelId]: message }))
          showToast(message)
        },
      }
    )
  }

  function handleWeek() {
    approveWeek.mutate(id, {
      onSuccess: () =>
        showToast("This week's batch approved. Pins, emails and the title test are scheduled."),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  const m = product.metrics ?? EMPTY_METRICS

  return (
    <>
      <StageBar product={product} />
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted-foreground">{product.brand?.title || productName(product)}</p>
          <h1 className="text-[30px]">Distribute</h1>
          <p className="mt-1.5 max-w-[60ch] text-[13.5px] leading-relaxed text-muted-foreground">
            RelayGuy runs the channels; the numbers are yours to see. Turn a channel on, approve the
            week's batch, watch clicks and leads come back from the connected accounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {nextApproval ? (
            <span className="text-[12.5px] text-muted-foreground">
              Next approval {nextApproval.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
            </span>
          ) : null}
          {anyOn ? (
            <button
              type="button"
              className={protoBtn()}
              disabled={busy || Boolean(nextApproval)}
              onClick={handleWeek}
            >
              {approveWeek.isPending ? <Spin /> : <Check className="size-4" />}
              Approve this week's batch
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-[18px] grid grid-cols-4 gap-2.5 max-md:grid-cols-2">
        <MetricCard
          label="Visits (30 d)"
          value={(m.visits ?? 0).toLocaleString()}
          hint="all channels"
        />
        <MetricCard label="Leads" value={String(m.leads ?? 0)} hint="email subscribers" />
        <MetricCard
          label="Sales"
          value={String(m.sales ?? 0)}
          hint={saleMoneyLabel(m.revenue ?? 0, m.netRevenue, m.sales ?? 0)}
        />
        <MetricCard
          label="Best channel"
          value={bestChannelLabel(product, channels)}
          hint="by clicks"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
        {channels.map((channel) => {
          const state = product.distribute?.[channel.id] ?? {}
          const gate = resolveChannelGate(channel, catalog.services, connected)
          const isOn = Boolean(state.on)
          const isSetting = Boolean(state.setting) || pendingChannel === channel.id
          const channelBusy = pendingChannel === channel.id
          const errorMessage = channelErrors[channel.id]

          return (
            <div
              key={channel.id}
              className={cn(
                "rounded-2xl border-[1.5px] border-border bg-card p-4",
                isOn && "border-success/50",
                errorMessage && !isOn && "border-destructive/50"
              )}
            >
              <header className="mb-2 flex items-center justify-between gap-2.5">
                <b className="text-[14.5px] font-semibold text-foreground">{channel.name}</b>
                {isOn ? (
                  <span className={protoChip({ variant: "mint" })}>
                    <ChipDot /> On
                  </span>
                ) : isSetting ? (
                  <span className={protoChip({ variant: "sun" })}>
                    <Spin /> Setting up
                  </span>
                ) : errorMessage ? (
                  <span className={protoChip({ variant: "coral" })}>Needs attention</span>
                ) : (
                  <span className={protoChip()}>Off</span>
                )}
              </header>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">{channel.desc}</p>

              {errorMessage ? (
                <div
                  className="mt-3 rounded-lg bg-destructive/10 px-2.5 py-2 text-[12.5px] leading-relaxed text-destructive"
                  role="alert"
                >
                  {errorMessage}
                </div>
              ) : null}

              {isOn ? (
                <>
                  <div className="my-3 flex flex-wrap gap-4">
                    {(state.nums ?? []).map((num) => (
                      <div key={num.label}>
                        <b className="block text-xl font-extrabold tracking-tight">{num.value}</b>
                        <span className="text-[11.5px] text-muted-foreground">{num.label}</span>
                      </div>
                    ))}
                  </div>
                  {channel.id === "seo" && (state.titleA || state.titleB) ? (
                    <SeoTitleClocks state={state} onPhaseDue={() => void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })} />
                  ) : null}
                  <div className="rounded-lg bg-muted px-2.5 py-2 text-[12.5px] text-foreground">
                    {channelStatusNote(state)}
                    {channel.id === "pinterest" && product.promote?.pins?.ready ? (
                      <span className="mt-1 block text-[11.5px] text-muted-foreground">
                        {product.promote.pins.ready} pin graphics ready in Promote.
                      </span>
                    ) : null}
                  </div>
                  <ChannelExtras extras={state.extras} />
                  {channel.id === "seo" && state.clickUrl ? (
                    <div className="mt-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 text-[12px] leading-relaxed text-muted-foreground">
                      <div className="mb-1 font-medium text-foreground">Tracked checkout link</div>
                      <a
                        href={state.clickUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-foreground underline-offset-2 hover:underline"
                      >
                        {state.clickUrl}
                      </a>
                      <p className="mt-1">
                        Share this link. It goes to your Whop checkout and counts clicks for the title test.
                      </p>
                    </div>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={protoBtn({ variant: "ghost" })}
                      disabled={busy}
                      onClick={() => handleOff(channel.id)}
                    >
                      {channelBusy && turnOff.isPending ? <Spin /> : null}
                      Turn off
                    </button>
                  </div>
                </>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {gate.kind === "comingSoon" ? (
                    <button type="button" className={protoBtn({ variant: "soft" })} disabled>
                      {gate.name} coming soon
                    </button>
                  ) : gate.kind === "connect" ? (
                    <Link
                      to={ROUTES.connections}
                      className={protoBtn({ variant: "soft" })}
                    >
                      Connect {gate.name} first
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className={protoBtn()}
                      disabled={busy}
                      onClick={() =>
                        channel.id === "seo"
                          ? openSeoTurnOnDialog((titles) => handleOn(channel.id, titles))
                          : handleOn(channel.id)
                      }
                    >
                      {channelBusy && turnOn.isPending ? <Spin /> : null}
                      {errorMessage ? "Try again" : "Turn on"}
                    </button>
                  )}
                  <span className="self-center text-[12.5px] text-muted-foreground">
                    {needsLabel(channel, catalog.services)}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

function needsLabel(channel: ChannelCatalogItem, services: ServiceCatalogItem[]) {
  if (!channel.needs.length) return "No account needed"
  const ids = channel.id === "affiliates" ? ["gumroad", "whop"] : channel.needs
  return `Needs ${ids.map((id) => services.find((s) => s.id === id)?.name ?? id).join(" or ")}`
}

function ChannelExtras({ extras }: { extras: ChannelState["extras"] }) {
  if (!extras) return null
  return (
    <div className="mt-2 space-y-2 text-[12px] leading-relaxed text-muted-foreground">
      {extras.pitch ? (
        <p className="rounded-lg border border-border/70 bg-background px-2.5 py-2">
          <b className="mb-1 block text-foreground">Affiliate pitch</b>
          {extras.pitch}
        </p>
      ) : null}
      {extras.creators?.length ? (
        <details className="rounded-lg border border-border/70 bg-background px-2.5 py-2">
          <summary className="cursor-pointer font-medium text-foreground">
            {extras.creators.length} creators in your niche
          </summary>
          <ul className="mt-1.5 space-y-1">
            {extras.creators.map((creator) => (
              <li key={creator.url || creator.name}>
                <a href={creator.url} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                  {creator.name}
                </a>
                {creator.followers ? ` · ${creator.followers}` : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {extras.suggestedTags?.length ? <p>Buyers search: {extras.suggestedTags.join(", ")}</p> : null}
    </div>
  )
}

function formatLeft(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function SeoTitleClocks({
  state,
  onPhaseDue,
}: {
  state: ChannelState
  onPhaseDue: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const phase = (state.titlePhase || "A").toUpperCase()
  const switchAt = state.titleSwitchAt ? Date.parse(state.titleSwitchAt) : NaN
  const endsAt = state.titleEndsAt ? Date.parse(state.titleEndsAt) : NaN
  const aLeft = phase === "A" && Number.isFinite(switchAt) ? switchAt - now : 0
  const bLeft = phase === "DONE" || !Number.isFinite(endsAt) ? 0 : endsAt - now
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (phase !== "A" || !Number.isFinite(switchAt) || now < switchAt) return
    onPhaseDue()
    const timer = window.setInterval(onPhaseDue, 5000)
    return () => window.clearInterval(timer)
  }, [phase, switchAt, now >= switchAt, onPhaseDue])

  return (
    <div className="my-3 space-y-2">
      <TitleClock
        label="Title A"
        title={state.titleA}
        left={formatLeft(aLeft)}
        interest={state.titleAInterest}
        live={phase === "A"}
        done={phase !== "A"}
      />
      <TitleClock
        label="Title B"
        title={state.titleB}
        left={formatLeft(bLeft)}
        interest={state.titleBInterest}
        live={phase === "B"}
        done={phase === "DONE"}
      />
    </div>
  )
}

function TitleClock({
  label,
  title,
  left,
  interest,
  live,
  done,
}: {
  label: string
  title?: string | null
  left: string
  interest?: TitleInterest | null
  live: boolean
  done: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg bg-muted px-2.5 py-2">
      <div className="min-w-0">
        <span className="text-[11.5px] text-muted-foreground">
          {label}
          {live ? " · live" : done ? " · done" : " · next"}
        </span>
        <b className="mt-0.5 block text-[13px] font-semibold leading-snug text-foreground">{title || "—"}</b>
      </div>
      <div className="shrink-0 text-right">
        {left !== "00:00:00" ? (
          <b className="block font-mono text-[13px] font-semibold tabular-nums tracking-tight">{left}</b>
        ) : null}
        {interest ? <SearchInterestMetric interest={interest} /> : null}
      </div>
    </div>
  )
}

function SearchInterestMetric({ interest }: { interest: TitleInterest }) {
  const pending = interest.status === "PENDING"
  const unavailable = interest.status === "UNAVAILABLE"

  return (
    <div>
      <b className="block text-base font-extrabold tracking-tight">
        {pending ? <Spin /> : unavailable ? "—" : (interest.score ?? 0).toLocaleString()}
      </b>
      <span className="block text-[11.5px] text-muted-foreground">
        {pending
          ? "Checking Google Trends"
          : unavailable
            ? "Trends unavailable"
            : ["Search interest", interest.direction].filter(Boolean).join(" · ")}
      </span>
    </div>
  )
}

function MetricCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className={cn(cardClass, "rounded-xl p-3.5")}>
      <span className="mb-0.5 block text-xs text-muted-foreground">{label}</span>
      <b className="block text-[22px] font-extrabold tracking-tight text-foreground">{value}</b>
      <small className="mt-0.5 block text-[11.5px] text-muted-foreground/80">{hint}</small>
    </div>
  )
}
