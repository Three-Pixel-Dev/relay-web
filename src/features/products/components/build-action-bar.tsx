import { useEffect, useState } from "react"
import { Bolt, Check, Paperclip } from "lucide-react"
import { Link } from "react-router"

import { Spin } from "@/components/common/spin"
import { openConnectModal } from "@/features/connections/components/connect-modal"
import { followThreadToEnd } from "@/features/products/components/thread-pane"
import { useOwnershipConfirm } from "@/features/products/hooks/use-ownership-confirm"
import { openSourceDialog } from "@/features/start/components/source-dialog"
import { ROUTES } from "@/constants/routes"
import { actionBarClass, fieldClass, linkClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import {
  useAddSourcesMutation,
  useApproveProductMutation,
  useCancelProductMutation,
  useContinueQualityProductMutation,
  useProceedProductMutation,
  useReopenFastMutation,
  useResumeProductMutation,
  useSuggestProductMutation,
} from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { useHandOverStore } from "@/shared/stores/hand-over.store"
import type { Product, RelayCatalog } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"
import { money } from "@/util/format"

interface BuildActionBarProps {
  product: Product
  catalog: RelayCatalog
}

const hintClass =
  "w-full min-w-0 text-[13px] leading-snug text-pretty text-muted-foreground sm:mr-auto sm:w-auto sm:flex-1"
const modalActionsClass = "mt-[22px] flex flex-wrap justify-end gap-2.5"

export function BuildActionBar({ product, catalog }: BuildActionBarProps) {
  const { data: workspace } = useWorkspaceQuery()
  const proceed = useProceedProductMutation()
  const continueQuality = useContinueQualityProductMutation()
  const addSources = useAddSourcesMutation()
  const approve = useApproveProductMutation()
  const cancel = useCancelProductMutation()
  const resume = useResumeProductMutation()
  const suggest = useSuggestProductMutation()
  const reopenFast = useReopenFastMutation()
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const confirmOwnership = useOwnershipConfirm()
  const i = product.cur
  const step = product.steps[i]
  const connected = (id: string) => workspace?.services[id]?.status === "connected"

  // Fast mode auto-advances steps 0-3, so a review/todo state is usually just a
  // one-second gap before the next step runs. Only surface the guided buttons
  // once that gap has lasted long enough that the server may be waiting on
  // the user (missing key, weak sources, a failure, a change request).
  const [stalledGapKey, setStalledGapKey] = useState<string | null>(null)
  const fastGapKey = `${product.id}:${i}:${step.status}`
  const fastAutoRunning =
    product.mode === "fast" && product.stage === "build" && i <= 3
  useEffect(() => {
    if (!fastAutoRunning || (step.status !== "review" && step.status !== "todo")) return
    const timer = window.setTimeout(() => setStalledGapKey(fastGapKey), 6000)
    return () => window.clearTimeout(timer)
  }, [fastAutoRunning, step.status, fastGapKey])
  const fastStalled = stalledGapKey === fastGapKey

  // Hand-over: the server is waiting for the user, so show the normal buttons
  // immediately instead of the running line. Latched per product until a step
  // is "running" again, so a brief gap after an action does not re-hide them.
  const handedOverId = useHandOverStore((state) => state.productId)
  const handedOver = handedOverId === product.id
  const markHandedOver = useHandOverStore((state) => state.mark)
  const clearHandedOver = useHandOverStore((state) => state.clear)
  useEffect(() => {
    if (step.status === "running") clearHandedOver(product.id)
  }, [step.status, product.id, clearHandedOver])

  function askSuggest() {
    openModal({
      title: "What should change?",
      body: (
        <SuggestForm
          pending={suggest.isPending}
          onSend={(text) => {
            if (suggest.isPending) return
            closeModal()
            followThreadToEnd()
            markHandedOver(product.id)
            suggest.mutate({ id: product.id, text })
          }}
        />
      ),
    })
  }

  function askCancel() {
    openModal({
      title: "Pause this product?",
      body: (
        <p className="text-muted-foreground">
          Everything made so far is kept. {money(product.spend)} already spent on AI is not refunded.
        </p>
      ),
      actions: (
        <>
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
            Keep going
          </button>
          <button
            type="button"
            className={protoBtn()}
            disabled={cancel.isPending}
            onClick={() => {
              if (cancel.isPending) return
              closeModal()
              followThreadToEnd()
              cancel.mutate(product.id)
            }}
          >
            Pause
          </button>
        </>
      ),
    })
  }

  if (product.stage === "paused") {
    return (
      <div className={actionBarClass}>
        <span className={hintClass}>Paused. Everything is kept.</span>
        <button
          type="button"
          className={protoBtn()}
          disabled={resume.isPending}
          onClick={() => {
            if (resume.isPending) return
            followThreadToEnd()
            markHandedOver(product.id)
            resume.mutate(product.id)
          }}
        >
          Resume
        </button>
      </div>
    )
  }

  if (product.stage !== "build") {
    return (
      <div className={actionBarClass}>
        <span className={hintClass}>Built. {money(product.spend)} in AI.</span>
        <Link to={ROUTES.product(product.id)} className={protoBtn({ variant: "ghost" })}>
          Product overview
        </Link>
        <Link to={ROUTES.publish(product.id)} className={protoBtn()}>
          Publish it
        </Link>
      </div>
    )
  }

  if (step.status === "running") {
    return (
      <div className={actionBarClass}>
        <span className={cn(hintClass, "inline-flex items-center gap-2")}>
          <Spin />
          {fastAutoRunning
            ? "Fast mode: running to the first section. You can pause any time."
            : `RelayGuy is working on step ${i + 1}.`}
        </span>
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={askCancel}>
          Stop
        </button>
      </div>
    )
  }

  // Fast mode: between automatic steps the state briefly sits at review/todo.
  // Show the running line (with Stop) instead of flashing guided buttons; only
  // fall through to the normal buttons once the gap has lasted ~6 seconds, or
  // immediately when the server is waiting on the user (error, missing key,
  // or a hand-over from a user action).
  const needsKey =
    (i === 0 && product.sources.length && !product.profile) ||
    i === 1 ||
    i === 3 ||
    i === 4
      ? "llm"
      : i === 5
        ? !connected("llm")
          ? "llm"
          : "img"
        : i === 6
          ? "img"
          : null
  const missingKey = Boolean(needsKey && !connected(needsKey))
  const waitingOnUser =
    Boolean(product.lastError?.message) || missingKey || handedOver
  if (
    fastAutoRunning &&
    !fastStalled &&
    !waitingOnUser &&
    (step.status === "review" || step.status === "todo")
  ) {
    return (
      <div className={actionBarClass}>
        <span className={cn(hintClass, "inline-flex items-center gap-2")}>
          <Spin />
          Fast mode: running to the first section. You can pause any time.
        </span>
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={askCancel}>
          Stop
        </button>
      </div>
    )
  }

  if (step.status === "quality_gate") {
    const warningText = product.qualityWarning || step.qualityWarning || ""
    const nonTeachable = warningText.startsWith("These sources cannot support")
    return (
      <div className={actionBarClass}>
        <span className={hintClass}>
          {nonTeachable
            ? "Add a real content source (not an invoice, receipt, or CV) to continue."
            : "Add more sources or continue anyway."}
        </span>
        <button
          type="button"
          className={protoBtn({ variant: nonTeachable ? "sun" : "soft" })}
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
        {!nonTeachable ? (
          <button
            type="button"
            className={protoBtn()}
            disabled={continueQuality.isPending}
            onClick={() => {
              followThreadToEnd()
              continueQuality.mutate(product.id, {
                onError: (err) => showToast(apiError(err).message),
              })
            }}
          >
            Continue anyway
          </button>
        ) : null}
      </div>
    )
  }

  if (step.status === "gate") {
    const isFastGate = product.mode === "fast" && i === 4
    const typeName = catalog.types.find((item) => item.id === product.type)?.name
    const askReopen = (stepName: "pocket" | "type") => {
      openModal({
        title: `Change ${stepName === "pocket" ? "pocket" : "product type"}?`,
        body: (
          <p className="text-muted-foreground">
            This removes the plan and the first section. Writing them again uses your AI credit.
          </p>
        ),
        actions: (
          <>
            <button
              type="button"
              className={protoBtn({ variant: "ghost" })}
              onClick={closeModal}
            >
              Keep it
            </button>
            <button
              type="button"
              className={protoBtn()}
              disabled={reopenFast.isPending}
              onClick={() => {
                if (reopenFast.isPending) return
                closeModal()
                followThreadToEnd()
                markHandedOver(product.id)
                reopenFast.mutate(
                  { id: product.id, step: stepName },
                  { onError: (err) => showToast(apiError(err).message) }
                )
              }}
            >
              Change it
            </button>
          </>
        ),
      })
    }
    return (
      <div className={cn(actionBarClass, isFastGate && "flex-wrap")}>
        <span
          className={cn(hintClass, isFastGate && "line-clamp-2 sm:w-full sm:flex-none")}
          title={isFastGate && product.pocket && typeName ? product.pocket.h : undefined}
        >
          {isFastGate && product.pocket && typeName
            ? `Fast picked ${product.pocket.h} as a ${typeName}. Approve the voice to write the rest.`
            : "Approve the voice to write the rest."}
        </span>
        {isFastGate && product.pocket ? (
          <button type="button" className={linkClass} onClick={() => askReopen("pocket")}>
            Change pocket
          </button>
        ) : null}
        {isFastGate && typeName ? (
          <button type="button" className={linkClass} onClick={() => askReopen("type")}>
            Change product type
          </button>
        ) : null}
        <button type="button" className={protoBtn({ variant: "danger" })} onClick={askCancel}>
          Cancel
        </button>
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={askSuggest}>
          Change the voice
        </button>
        <button
          type="button"
          className={protoBtn({ variant: "mint" })}
          disabled={approve.isPending}
          onClick={() => {
            followThreadToEnd()
            approve.mutate(product.id)
          }}
        >
          <Check className="size-4" /> Voice is right, write the rest
        </button>
      </div>
    )
  }

  if (step.status === "review") {
    if (i === 0 && product.profile && product.profile.viable === false) {
      return (
        <div className={actionBarClass}>
          <span className={hintClass}>
            These sources cannot support a paid product yet. Add a real content source to continue.
          </span>
          <button
            type="button"
            className={protoBtn()}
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
        </div>
      )
    }
    if (i === 1) {
      const hasPocket = Boolean(product.pocket)
      return (
        <div className={actionBarClass}>
          <span className={hintClass}>
            {hasPocket
              ? "Switch pockets above, or continue to Product type."
              : "Pick a pocket above."}
          </span>
          <button
            type="button"
            className={protoBtn({ variant: "danger" })}
            disabled={cancel.isPending}
            onClick={askCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={protoBtn({ variant: "ghost" })}
            disabled={suggest.isPending}
            onClick={askSuggest}
          >
            Suggest a change
          </button>
          {hasPocket ? (
            <button
              type="button"
              className={protoBtn({ variant: "mint" })}
              disabled={approve.isPending}
              onClick={() => {
                if (approve.isPending) return
                followThreadToEnd()
                approve.mutate(product.id)
              }}
            >
              <Check className="size-4" /> Looks good, continue
            </button>
          ) : null}
        </div>
      )
    }
    if (i === 2) {
      const hasType = Boolean(product.type)
      return (
        <div className={actionBarClass}>
          <span className={hintClass}>
            {hasType
              ? "Switch formats above, or continue to Structure."
              : "Pick a product type above."}
          </span>
          <button type="button" className={protoBtn({ variant: "danger" })} onClick={askCancel}>
            Cancel
          </button>
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={askSuggest}>
            Suggest a change
          </button>
          {hasType ? (
            <button
              type="button"
              className={protoBtn({ variant: "mint" })}
              disabled={approve.isPending}
              onClick={() => {
                followThreadToEnd()
                approve.mutate(product.id)
              }}
            >
              <Check className="size-4" /> Looks good, continue
            </button>
          ) : null}
        </div>
      )
    }
    return (
      <div className={actionBarClass}>
        <span className={hintClass}>Happy with it?</span>
        <button
          type="button"
          className={protoBtn({ variant: "danger" })}
          disabled={cancel.isPending}
          onClick={askCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className={protoBtn({ variant: "ghost" })}
          disabled={suggest.isPending}
          onClick={askSuggest}
        >
          Suggest a change
        </button>
        <button
          type="button"
          className={protoBtn({ variant: "mint" })}
          disabled={approve.isPending}
          onClick={() => {
            if (approve.isPending) return
            followThreadToEnd()
            approve.mutate(product.id)
          }}
        >
          <Check className="size-4" /> Looks good, continue
        </button>
      </div>
    )
  }

  const need = needsKey
  const service = need ? catalog.services.find((item) => item.id === need) : undefined
  const missing = missingKey
  const hasLastError = Boolean(product.lastError?.message)

  return (
    <div className={actionBarClass}>
      <span className={cn(hintClass, hasLastError && !missing && "text-destructive")}>
        {missing
          ? `RelayGuy needs your ${service?.name} key for this step.`
          : hasLastError
            ? product.lastError?.message
            : `RelayGuy will do step ${i + 1}: ${catalog.buildSteps[i].toLowerCase()}.`}
      </span>
      <button
        type="button"
        className={protoBtn({ variant: "danger" })}
        disabled={cancel.isPending}
        onClick={askCancel}
      >
        Cancel
      </button>
      <button
        type="button"
        className={protoBtn({ variant: "ghost" })}
        disabled={suggest.isPending}
        onClick={askSuggest}
      >
        Suggest
      </button>
      {missing && service ? (
        <button type="button" className={protoBtn()} onClick={() => { followThreadToEnd(); openConnectModal(service) }}>
          Add {service.name} key
        </button>
      ) : (
        <>
          {product.lastError?.code === "AUTH" ? (
            <Link to={ROUTES.connections} className={protoBtn({ variant: "soft" })}>
              Open Connections
            </Link>
          ) : null}
          <button
            type="button"
            className={protoBtn()}
            disabled={proceed.isPending}
            onClick={() => {
              if (proceed.isPending) return
              followThreadToEnd()
              proceed.mutate(product.id, {
                onError: (err) => showToast(apiError(err).message),
              })
            }}
          >
            <Bolt className="size-4" /> {hasLastError ? "Retry" : "Proceed"}
          </button>
        </>
      )}
    </div>
  )
}

function SuggestForm({
  onSend,
  pending = false,
}: {
  onSend: (text: string) => void
  pending?: boolean
}) {
  return (
    <>
      <textarea id="sg" className={fieldClass} placeholder="What should change?" />
      <div className={modalActionsClass}>
        <button
          type="button"
          className={protoBtn({ variant: "ghost" })}
          onClick={() => useUiStore.getState().closeModal()}
        >
          Cancel
        </button>
        <button
          type="button"
          className={protoBtn()}
          disabled={pending}
          onClick={() => {
            if (pending) return
            const value = (document.getElementById("sg") as HTMLTextAreaElement | null)?.value ?? ""
            onSend(value)
          }}
        >
          Send
        </button>
      </div>
    </>
  )
}
