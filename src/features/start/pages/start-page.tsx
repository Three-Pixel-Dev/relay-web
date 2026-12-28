import { ArrowUp, ArrowRight, Paperclip, Flame, FileText, User, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router"

import { PlansPicker } from "@/components/common/plans-picker"
import { RelayGuyMark } from "@/components/common/relayguy-mark"
import { SourceChips } from "@/components/common/source-chips"
import { ChipDot, Spin } from "@/components/common/spin"
import { ROUTES } from "@/constants/routes"
import { useOwnershipConfirm } from "@/features/products/hooks/use-ownership-confirm"
import { openSourceDialog } from "@/features/start/components/source-dialog"
import { StartOrbitMenu } from "@/features/start/components/start-orbit-menu"
import { fieldClass, labelClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCreateProductMutation, useFastEstimateQuery } from "@/shared/queries/product.query"
import { useTrendingIdeasQuery } from "@/shared/queries/trending.query"
import {
  useMarkOnboardedMutation,
  useWorkspaceQuery,
} from "@/shared/queries/workspace.query"
import { openPlanPicker } from "@/lib/require-sub"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"
import { formatDate, money } from "@/util/format"
import { isValidSourceLink, linkKind, linkName, sourceChipLabel, uid } from "@/util/source"

import type { BuildMode, SourceItem } from "@/shared/types/relay"

export function StartPage() {
  const navigate = useNavigate()
  const { data: workspace } = useWorkspaceQuery()
  const createProduct = useCreateProductMutation()
  const markOnboarded = useMarkOnboardedMutation()
  const showToast = useUiStore((state) => state.showToast)
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const confirmOwnership = useOwnershipConfirm()
  const [mode, setMode] = useState<BuildMode>("guided")
  const [name, setName] = useState("")
  const [input, setInput] = useState("")
  const [sources, setSources] = useState<SourceItem[]>([])
  const [showTrend, setShowTrend] = useState(false)
  const trending = useTrendingIdeasQuery(showTrend)
  const [fastConfirm, setFastConfirm] = useState<{
    text: string
    name: string
    extra?: { name?: string; forElse?: boolean; client?: string; sources?: SourceItem[] }
  } | null>(null)
  const fastEstimate = useFastEstimateQuery(
    fastConfirm ? (fastConfirm.extra?.sources ?? sources).length > 0 : sources.length > 0,
    mode === "fast"
  )
  const nameInputRef = useRef<HTMLInputElement>(null)
  const lastPickedIdeaRef = useRef<string | null>(null)
  const didPromptOnboard = useRef(false)
  const fastConfirmingRef = useRef(false)

  useEffect(() => {
    if (didPromptOnboard.current) return
    if (!workspace || workspace.seen?.onboard || workspace.sub) return
    didPromptOnboard.current = true
    markOnboarded.mutate()
    openModal({
      title: "One price. Your product, built, listed and seen.",
      body: (
        <>
          <p className="mb-4 text-muted-foreground">
            Tell RelayGuy what you know. Add your documents or a creator’s YouTube or Instagram
            link. It finds the profitable pocket, writes and designs the product from those
            sources, sells it through Whop, and runs the channels that bring people. You
            proceed, suggest or cancel at each step.
          </p>
          <PlansPicker onPicked={closeModal} />
        </>
      ),
      actions: (
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          Look around first
        </button>
      ),
    })
  }, [workspace, markOnboarded, openModal, closeModal])

  const fastEstimateUsd = fastEstimate.data?.usd ?? null
  const fastEstimateText =
    fastEstimate.isPending || fastEstimate.isFetching
      ? "Estimating the cost…"
      : fastEstimateUsd != null
        ? `About ${money(fastEstimateUsd)} in AI to finish the whole product.`
        : "Cost estimate is not available right now."

  useEffect(() => {
    if (!fastConfirm) return
    openModal({
      title: "Start in Fast mode?",
      onClose: () => setFastConfirm(null),
      body: (
        <>
          <p className="text-muted-foreground">
            RelayGuy reads your sources, picks the best pocket and product type, plans the sections
            and writes the first one. Then it stops and asks you.
          </p>
          <p className="mt-3 text-sm font-semibold text-foreground">{fastEstimateText}</p>
        </>
      ),
      actions: (
        <>
          <button
            type="button"
            className={protoBtn({ variant: "ghost" })}
            onClick={() => {
              closeModal()
              setFastConfirm(null)
            }}
          >
            Not now
          </button>
          <button type="button" className={protoBtn()} onClick={confirmFastStart}>
            Start
          </button>
        </>
      ),
    })
    // Re-open when the pending start or its estimate changes; openModal replaces, never stacks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fastConfirm, fastEstimateText])

  function pickIdea(title: string) {
    setInput(title)
    if (!name.trim() || name.trim() === lastPickedIdeaRef.current) {
      setName(title)
    }
    lastPickedIdeaRef.current = title
    setShowTrend(false)
    nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    showToast("Idea added. Add sources if you have any, then press Start.")
  }

  function start(
    text: string,
    extra?: { name?: string; forElse?: boolean; client?: string; sources?: SourceItem[] }
  ) {
    const resolvedName = (extra?.name ?? name).trim()
    const resolvedSources = extra?.sources ?? sources
    if (!resolvedName && !text.trim() && resolvedSources.length === 0) {
      showToast("Describe what you know or attach a source to start.")
      return
    }
    if (mode === "fast") {
      fastConfirmingRef.current = false
      setFastConfirm({ text, name: resolvedName, extra })
      return
    }
    confirmOwnership(resolvedSources, extra?.forElse, () =>
      doCreate(text, resolvedName, resolvedSources, extra)
    )
  }

  function confirmFastStart() {
    if (!fastConfirm || createProduct.isPending || fastConfirmingRef.current) return
    fastConfirmingRef.current = true
    const { text, name: resolvedName, extra } = fastConfirm
    setFastConfirm(null)
    closeModal()
    const resolvedSources = extra?.sources ?? sources
    confirmOwnership(resolvedSources, extra?.forElse, () =>
      doCreate(text, resolvedName, resolvedSources, extra)
    )
  }

  function doCreate(
    text: string,
    resolvedName: string,
    resolvedSources: SourceItem[],
    extra?: { name?: string; forElse?: boolean; client?: string; sources?: SourceItem[] }
  ) {
    createProduct.mutate(
      {
        name: resolvedName,
        input: text,
        mode,
        forElse: extra?.forElse,
        client: extra?.client,
        sources: resolvedSources,
      },
      {
        onSuccess: (product) => {
          setSources([])
          setName("")
          setInput("")
          navigate(ROUTES.build(product.id))
        },
        onError: (error) => {
          if (!openPlanPicker(error)) showToast(apiError(error).message)
        },
      }
    )
  }

  function openAgency() {
    openModal({
      title: "Building for someone else",
      body: <AgencyForm onStart={start} />,
      actions: (
        <>
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" form="agency-form" className={protoBtn()}>
            Start
          </button>
        </>
      ),
    })
  }

  function openSources() {
    openSourceDialog({ sources, onChange: setSources })
  }

  function submitStart() {
    start(input.trim())
  }

  const trendingPanel = !showTrend ? null : trending.isPending ? (
    <p className="mt-3.5 flex items-center gap-2 text-[13px] text-muted-foreground">
      <Spin />
      Loading ideas…
    </p>
  ) : trending.isError ? (
    <p className="mt-3.5 text-[13px] text-muted-foreground">
      Trending ideas could not load. Try again in a moment.
    </p>
  ) : !trending.data?.ideas.length ? (
    <p className="mt-3.5 text-[13px] text-muted-foreground">
      New ideas are being prepared. Check back a bit later.
    </p>
  ) : (
    <>
      <div className="mt-3.5 grid grid-cols-3 gap-2.5 text-left max-md:grid-cols-1">
        {trending.data.ideas.map((idea) => (
          <button
            type="button"
            className="rounded-xl border border-border bg-muted px-3.5 py-3 text-left hover:border-primary"
            key={idea.title}
            onClick={() => pickIdea(idea.title)}
          >
            <b className="block text-[13.5px]">{idea.title}</b>
            <small className="text-xs text-muted-foreground">{idea.stats}</small>
          </button>
        ))}
      </div>
      {trending.data.updatedAt ? (
        <p className="mt-2.5 text-xs text-muted-foreground">
          Checked on {formatDate(trending.data.updatedAt)}. Numbers from YouTube (last 30 days), Etsy
          and Google Trends.
        </p>
      ) : null}
    </>
  )

  return (
    <section className="start-page relative mx-auto mt-4 max-w-[760px] text-center max-md:mt-1 max-md:pb-[11rem]">
      <div className="mb-[18px] flex flex-col items-center gap-2.5 max-md:mb-3">
        <RelayGuyMark size={92} className="border-[1.5px] max-md:h-[76px] max-md:w-[76px]" />
        <span className="font-heading text-[13px] tracking-[-0.02em] text-foreground">
          Hey, I&apos;m RelayGuy.
        </span>
      </div>
      <h1 className="text-[clamp(26px,7.5vw,40px)] leading-[1.08] tracking-tight text-balance max-md:px-4">
        What do you know, care about, or want to help people with?
      </h1>

      <div className="mt-[26px] mb-3 rounded-[18px] border-[1.5px] border-border-strong bg-card p-3 text-left max-md:hidden sm:p-4">
        <div className="mb-3 border-b border-border pb-3">
          <label
            htmlFor="start-product-name"
            className="mb-1 block text-xs  font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Product name <span className="font-normal normal-case text-dim">(optional)</span>
          </label>
          <input
            id="start-product-name"
            ref={nameInputRef}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                submitStart()
              }
            }}
            placeholder="e.g. Reactive Dog Walking Guide"
            className="w-full border-0 bg-transparent p-1 text-base font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-dim"
          />
        </div>
        <textarea
          className="min-h-[70px] w-full resize-none border-0 bg-transparent p-1 text-base text-foreground outline-none placeholder:text-dim"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              submitStart()
            }
          }}
          placeholder="What is it about? (optional if you add sources — e.g. a skill or method you know, a group you understand, a problem you have solved)"
        />
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <ModeToggle mode={mode} onChange={setMode} />
          <span className="min-w-0 flex-1 text-[13px] text-muted-foreground">
            {mode === "guided"
              ? "RelayGuy asks before each step"
              : "RelayGuy runs to the first draft, then asks"}
          </span>
          <button
            type="button"
            className="ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
            aria-label="Start"
            onClick={submitStart}
          >
            <ArrowUp className="size-[18px]" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap justify-center gap-2 max-md:hidden">
        <SourceChips sources={sources} onRemove={(id) => setSources((list) => list.filter((s) => s.id !== id))} />
      </div>
      <div className="max-md:hidden">
        <StartOpt
          icon={<Paperclip className="size-[18px]" />}
          title="Add sources"
          body="Upload documents, notes, transcripts, audio, or video, or paste a YouTube, Instagram or web link. RelayGuy writes from them and cites them."
          onClick={openSources}
        />
        <StartOpt
          icon={<Flame className="size-[18px]" />}
          title="Trending ideas"
          body="What people are searching for this month, with numbers. Pick one if you have nothing to say yet."
          onClick={() => setShowTrend((value) => !value)}
        />
        {trendingPanel}
        <StartOpt
          icon={<User className="size-[18px]" />}
          title={
            <>
              I’m building for someone else{" "}
              <span className={cn(protoChip({ variant: "lilac" }), "ml-1.5")}>
                <ChipDot />
                Agency mode
              </span>
            </>
          }
          body="Paste a creator’s YouTube or Instagram link. RelayGuy studies their content and builds the product in their voice."
          onClick={openAgency}
        />
        <p className="mt-[30px] text-xs text-dim">
          Describe what you know or attach your sources and press Start. Leave the name blank and it
          stays Untitled until RelayGuy finds a niche.
        </p>
      </div>

      <div className="hidden max-md:block">{trendingPanel}</div>

      <StartOrbitMenu />

      <div className="fixed inset-x-0 bottom-0 z-10 hidden  bg-background px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-md:block">
        <div className="mb-2 flex items-end justify-between gap-2">
          <ModeToggle mode={mode} onChange={setMode} />
          {sources.length ? (
            <AttachPreview
              sources={sources}
              onOpen={openSources}
              onRemove={(id) => setSources((list) => list.filter((s) => s.id !== id))}
            />
          ) : null}
        </div>
        <div className="rounded-[18px] border-[1.5px] border-border-strong bg-card p-2 text-left">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Product name (optional)"
            className="w-full border-b border-border-strong bg-transparent px-1.5 pt-1 text-[12px] font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-dim pb-2"
          />
          <textarea
            rows={2}
            className="max-h-28 min-h-[44px] w-full resize-none border-0 bg-transparent px-1.5 py-1 text-[15px] text-foreground outline-none placeholder:text-dim"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="What is it about?"
          />
          <div className="mt-1 flex items-center gap-1.5">
            <PromptAction label="Attach file" onClick={openSources}>
              <Paperclip className="size-4" />
            </PromptAction>
            <PromptAction
              label="Trending ideas"
              active={showTrend}
              onClick={() => setShowTrend((value) => !value)}
            >
              <Flame className="size-4" />
            </PromptAction>
            <PromptAction label="Agency mode" onClick={openAgency}>
              <User className="size-4" />
            </PromptAction>
            <button
              type="button"
              className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
              aria-label="Start"
              onClick={submitStart}
            >
              <ArrowUp className="size-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

interface ModeToggleProps {
  mode: BuildMode
  onChange: (mode: BuildMode) => void
}

function PromptAction({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border border-border text-foreground",
        active && "border-foreground bg-foreground text-background"
      )}
    >
      {children}
    </button>
  )
}

function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <span className="inline-flex shrink-0 overflow-hidden rounded-full border border-border">
      <button
        type="button"
        className={cn(
          "px-3 py-1.5 text-[12.5px] font-semibold text-muted-foreground",
          mode === "guided" && "bg-foreground text-background"
        )}
        onClick={() => onChange("guided")}
      >
        Guided
      </button>
      <button
        type="button"
        className={cn(
          "px-3 py-1.5 text-[12.5px] font-semibold text-muted-foreground",
          mode === "fast" && "bg-foreground text-background"
        )}
        onClick={() => onChange("fast")}
      >
        Fast
      </button>
    </span>
  )
}

interface AttachPreviewProps {
  sources: SourceItem[]
  onOpen: () => void
  onRemove: (id: string) => void
}

function isImageSource(source: SourceItem) {
  if (source.file?.type.startsWith("image/")) return true
  return /\.(png|jpe?g|gif|webp|avif)$/i.test(source.name)
}

function AttachPreview({ sources, onOpen, onRemove }: AttachPreviewProps) {
  const first = sources[0]
  const extra = Math.max(0, sources.length - 1)
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!first?.file || !isImageSource(first)) {
      setThumbUrl(null)
      return
    }
    const url = URL.createObjectURL(first.file)
    setThumbUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [first])

  if (!first) return null

  const kind = sourceChipLabel(first.kind, first.name)

  return (
    <div className="relative h-[88px] w-[88px] shrink-0">
      <button
        type="button"
        onClick={onOpen}
        className="flex size-full flex-col overflow-hidden rounded-[14px] border border-border-strong bg-card text-left shadow-sm"
        aria-label="View attached files"
      >
        <span className="relative min-h-0 flex-1 bg-muted">
          {thumbUrl ? (
            <img src={thumbUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <FileText className="size-7" />
            </span>
          )}
        </span>
        <span className="truncate px-2 py-1 text-[10px] font-semibold leading-tight text-foreground">
          {first.name}
        </span>
      </button>
      <span className="pointer-events-none absolute top-1.5 left-1.5 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-lilac uppercase">
        {kind}
      </span>
      {extra > 0 ? (
        <span className="absolute right-1.5 bottom-7 grid min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">
          +{extra}
        </span>
      ) : null}
      <button
        type="button"
        className="absolute top-1 right-1 grid size-6 place-items-center rounded-full border border-border bg-background text-muted-foreground"
        aria-label="Remove file"
        onClick={(event) => {
          event.stopPropagation()
          onRemove(first.id)
        }}
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  )
}

interface StartOptProps {
  icon: React.ReactNode
  title: React.ReactNode
  body: string
  onClick: () => void
}

function StartOpt({ icon, title, body, onClick }: StartOptProps) {
  return (
    <button
      type="button"
      className="mt-2.5 flex w-full cursor-pointer items-start gap-3 rounded-[14px] border border-border bg-card px-3 py-3.5 text-left hover:border-border-strong sm:items-center sm:px-4"
      onClick={onClick}
    >
      <span className="mt-0.5 shrink-0 sm:mt-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <b className="block text-sm text-pretty">{title}</b>
        <small className="text-[12.5px] leading-snug text-muted-foreground">{body}</small>
      </div>
      <span className="mt-0.5 shrink-0 text-muted-foreground sm:mt-0">
        <ArrowRight className="size-4" />
      </span>
    </button>
  )
}

interface AgencyFormProps {
  onStart: (
    text: string,
    extra: { name: string; forElse: boolean; client?: string; sources?: SourceItem[] }
  ) => void
}

function AgencyForm({ onStart }: AgencyFormProps) {
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const [productName, setProductName] = useState("")
  const [client, setClient] = useState("")
  const [yt, setYt] = useState("")
  const [ig, setIg] = useState("")
  const [know, setKnow] = useState("")

  return (
    <form
      id="agency-form"
      onSubmit={(event) => {
        event.preventDefault()
        const sources: SourceItem[] = []
        for (const value of [yt, ig]) {
          const v = value.trim()
          if (!v) continue
          if (!isValidSourceLink(v)) {
            showToast("We couldn't read this link")
            return
          }
          sources.push({ id: uid(), kind: linkKind(v), name: linkName(v), url: v })
        }
        if (!sources.length && !know.trim()) {
          showToast("Paste their YouTube or Instagram link, or say what they teach.")
          return
        }
        closeModal()
        onStart(know.trim(), {
          name: productName.trim(),
          forElse: true,
          client: client.trim(),
          sources,
        })
      }}
    >
      <p className="mb-3 text-[13px] text-muted-foreground">
        Add at least one link or document. RelayGuy studies their content, shows you what it found,
        then builds in their voice. The product lives in your workspace.
      </p>
      <div className="grid gap-3.5">
        <div>
          <label className={labelClass}>Product name (optional)</label>
          <input
            className={fieldClass}
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. Creator Content Playbook"
          />
        </div>
        <div>
          <label className={labelClass}>Who is it for?</label>
          <input
            className={fieldClass}
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Name or handle"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 max-md:grid-cols-1">
          <div>
            <label className={labelClass}>Their YouTube</label>
            <input
              className={fieldClass}
              value={yt}
              onChange={(e) => setYt(e.target.value)}
              placeholder="youtube.com/@channel"
            />
          </div>
          <div>
            <label className={labelClass}>Their Instagram</label>
            <input
              className={fieldClass}
              value={ig}
              onChange={(e) => setIg(e.target.value)}
              placeholder="instagram.com/handle"
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>What do they teach? (optional)</label>
          <textarea className={fieldClass} value={know} onChange={(e) => setKnow(e.target.value)} />
        </div>
      </div>
    </form>
  )
}
