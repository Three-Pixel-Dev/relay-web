import { useState } from "react"
import { Check, ChevronDown, Pencil } from "lucide-react"
import { useParams } from "react-router"

import type { ReactNode } from "react"

import { JumpScroll } from "@/components/common/jump-scroll"
import { SourceChips } from "@/components/common/source-chips"
import { StageBar } from "@/components/common/stage-bar"
import { BuildActionBar } from "@/features/products/components/build-action-bar"
import { ProductAccessDenied } from "@/features/products/components/product-access-denied"
import { ProductPageSkeleton } from "@/features/products/components/product-page-skeleton"
import { useOwnershipConfirm } from "@/features/products/hooks/use-ownership-confirm"
import { StepCard } from "@/features/products/components/step-card"
import { ThreadMessage } from "@/features/products/components/thread-message"
import { followThreadToEnd, ThreadPane } from "@/features/products/components/thread-pane"
import { openSourceDialog } from "@/features/start/components/source-dialog"
import { cardClass, fieldClass, kvClass, linkClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  useAddSourcesMutation,
  useProductEvents,
  useProductQuery,
  useRenameProductMutation,
} from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { useHandOverStore } from "@/shared/stores/hand-over.store"
import { apiError } from "@/util/api-error"
import type { Product, RelayCatalog } from "@/shared/types/relay"
import { money, pluralize, productName } from "@/util/format"

export function BuildPage() {
  const { id = "" } = useParams()
  const { data: product, isLoading } = useProductQuery(id, true)
  const { data: catalog } = useCatalogQuery()
  const addSources = useAddSourcesMutation()
  const renameProduct = useRenameProductMutation()
  const showToast = useUiStore((state) => state.showToast)
  const confirmOwnership = useOwnershipConfirm()
  const markHandedOver = useHandOverStore((state) => state.mark)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState("")
  const isRunning = Boolean(
    product && product.stage === "build" && product.steps[product.cur]?.status === "running"
  )
  useProductEvents(id, isRunning, product?.cur)

  if (isLoading || !catalog) return <ProductPageSkeleton />
  if (!product) return <ProductAccessDenied />

  const shown = new Set<number>()
  const thread: { key: string; node: ReactNode }[] = []
  for (const message of product.thread) {
    thread.push({
      key: `${message.t}-${message.text.slice(0, 12)}`,
      node: (
        <ThreadMessage who={message.who} text={message.text} at={message.t} />
      ),
    })
    if (message.who !== "relay") continue
    let idx = -1
    if (/^Got it[:.]|^No input/.test(message.text)) idx = 0
    const match = message.text.match(/^Next: \*\*(.+?)\*\*/)
    if (match) idx = catalog.buildSteps.findIndex((step) => step.toLowerCase() === match[1].toLowerCase())
    if (idx >= 0 && !shown.has(idx)) {
      shown.add(idx)
      thread.push({
        key: `step-${idx}`,
        node: <StepCard product={product} index={idx} catalog={catalog} />,
      })
    }
  }

  const typeName = catalog.types.find((item) => item.id === product.type)?.name
  const lastMessage = product.thread.at(-1)
  const pinToEnd = lastMessage?.who === "you"

  const scrollKey = `${product.thread.length}-${product.updated}-${product.steps[product.cur]?.status}`

  const asideProps = {
    product,
    catalog,
    typeName,
    editingName,
    nameDraft,
    setNameDraft,
    setEditingName,
    renamePending: renameProduct.isPending,
    onRename: () => {
      const trimmed = nameDraft.trim()
      if (!trimmed) return
      renameProduct.mutate(
        { id: product.id, name: trimmed },
        {
          onSuccess: () => {
            setEditingName(false)
            showToast("Product renamed.")
          },
          onError: (err) => showToast(apiError(err).message),
        }
      )
    },
    onAddSources: () =>
      openSourceDialog({
        sources: product.sources,
        late: product.cur > 0,
        onDone: (sources) => {
          const added = sources.filter((s) => !product.sources.some((p) => p.id === s.id))
          if (added.length) {
            confirmOwnership(added, product.forElse, () => {
              followThreadToEnd()
              markHandedOver(product.id)
              addSources.mutate({ id: product.id, sources: added })
            })
          }
        },
      }),
  }

  return (
    <div className="product-run flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <StageBar product={product} />
      <details className="group mb-3 shrink-0 rounded-lg border border-border bg-card lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 truncate">
            Plan · step {product.cur + 1} of 7
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="max-h-[45svh] overflow-y-auto px-3 pb-3">
          <BuildAside {...asideProps} />
        </div>
      </details>
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_340px] grid-rows-[minmax(0,1fr)] items-stretch gap-6 overflow-hidden max-lg:grid-cols-1">
        <ThreadPane
          scrollKey={scrollKey}
          pinToEnd={pinToEnd}
          footer={<BuildActionBar product={product} catalog={catalog} />}
        >
          {thread.map((item) => (
            <div key={item.key}>{item.node}</div>
          ))}
        </ThreadPane>
        <JumpScroll
          className="h-full min-h-0 max-lg:hidden"
          scrollKey={`${product.sources.length}-${product.updated}`}
        >
          <BuildAside {...asideProps} />
        </JumpScroll>
      </div>
    </div>
  )
}

interface BuildAsideProps {
  product: Product
  catalog: RelayCatalog
  typeName?: string
  editingName: boolean
  nameDraft: string
  setNameDraft: (value: string) => void
  setEditingName: (value: boolean) => void
  renamePending: boolean
  onRename: () => void
  onAddSources: () => void
}

function BuildAside({
  product,
  catalog,
  typeName,
  editingName,
  nameDraft,
  setNameDraft,
  setEditingName,
  renamePending,
  onRename,
  onAddSources,
}: BuildAsideProps) {
  return (
    <>
      <div className={cn(cardClass, "mb-3.5 max-lg:border-0 max-lg:p-0")}>
        <div className="mb-2 flex items-center justify-between gap-2">
          {editingName ? (
            <form
              className="flex min-w-0 flex-1 items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault()
                onRename()
              }}
            >
              <input
                type="text"
                className={cn(fieldClass, "min-w-0 flex-1 py-1 text-xs")}
                value={nameDraft}
                autoFocus
                maxLength={200}
                onChange={(e) => setNameDraft(e.target.value)}
              />
              <button
                type="submit"
                className={cn(protoBtn({ variant: "soft" }), "shrink-0 px-2 py-1 text-xs max-md:min-h-8 max-md:px-2.5 max-md:py-2")}
                disabled={renamePending}
              >
                Save
              </button>
            </form>
          ) : (
            <>
              <b className="min-w-0 truncate text-sm">{productName(product)}</b>
              <button
                type="button"
                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground max-md:min-h-8 max-md:min-w-8 max-md:p-2"
                title="Rename product"
                onClick={() => {
                  setNameDraft(productName(product))
                  setEditingName(true)
                }}
              >
                <Pencil className="size-3.5" />
              </button>
            </>
          )}
        </div>
        <h3>Plan</h3>
        <div className="mt-2.5 grid gap-1">
          {catalog.buildSteps.map((label, i) => {
            const status = product.steps[i].status
            const isCur = i === product.cur && product.stage === "build"
            const who =
              i === 0
                ? product.sources.length
                  ? "Text model"
                  : "you"
                : i === 2
                  ? "you"
                  : i === 5
                    ? "Image model"
                    : i === 6
                      ? "RelayGuy"
                      : "Text model"
            return (
              <div
                className={cn(
                  "grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
                  isCur && "bg-muted"
                )}
                key={label}
              >
                <span
                  className={cn(
                    "grid size-[18px] shrink-0 place-items-center rounded-full text-[10px] bg-secondary text-muted-foreground",
                    status === "done" && "bg-success/20 text-success",
                    isCur && "bg-primary text-primary-foreground"
                  )}
                >
                  {status === "done" ? <Check className="size-2.5" /> : i + 1}
                </span>
                <span className="min-w-0 truncate">{label}</span>
                <small className="max-w-[7.5rem] shrink-0 truncate text-right text-[11.5px] text-dim">
                  {who}
                </small>
              </div>
            )
          })}
        </div>
      </div>
      <div className={cn(cardClass, "mb-3.5")}>
        <h3>Spend</h3>
        <div className={kvClass}>
          <span className="text-muted-foreground">AI so far</span>
          <b>
            {product.spend > 0 && product.spend < 0.01
              ? `$${product.spend.toFixed(4)}`
              : money(product.spend)}
          </b>
        </div>
        <div className={kvClass}>
          <span className="min-w-0 text-muted-foreground">Estimate to Ready</span>
          {product.pricingAvailable === false || product.remainingEstimate == null ? (
            <span className="shrink-0 text-xs text-muted-foreground">Unavailable</span>
          ) : (
            <b className="shrink-0">{money((product.spend || 0) + product.remainingEstimate)}</b>
          )}
        </div>
        {product.pricingAvailable === false ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {product.pricingMessage ||
              "Published AI rates unavailable — cost estimate cannot be calculated right now."}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-dim">
          Estimate to Ready is projected total (tokens × published catalog rates).
        </p>
      </div>
      <div className={cn(cardClass, "mb-3.5 min-w-0 overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <h3>Sources</h3>
          <button type="button" className={linkClass} onClick={onAddSources}>
            Add
          </button>
        </div>
        {product.sources.length ? (
          <>
            <div className="mt-2.5">
              <SourceChips sources={product.sources} />
            </div>
            <p className="mt-2 text-xs text-dim">
              {product.profile
                ? `${pluralize(product.profile.read.passages, "passage")} indexed. Sections cite them.`
                : "Read at step 1."}
            </p>
          </>
        ) : (
          <p className="mt-2 text-[13px] text-muted-foreground">
            None. RelayGuy writes from research and what you typed.
          </p>
        )}
      </div>
      {product.pocket && product.profile?.viable !== false ? (
        <div className={cn(cardClass, "mb-3.5")}>
          <h3>Pocket</h3>
          <p className="mt-2 text-[13px] text-muted-foreground">{product.pocket.h}</p>
          {typeName ? (
            <p className="mt-2 text-[13px]">
              <span className={protoChip({ variant: "outline" })}>{typeName}</span>
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
