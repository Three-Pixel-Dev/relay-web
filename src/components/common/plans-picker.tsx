import { ShieldIcon } from "lucide-react"
import { useCallback, useState } from "react"

import { ChipDot } from "@/components/common/spin"
import { openPaddleOverlay } from "@/features/connections/lib/paddle-checkout"
import { StripeEmbeddedCheckout } from "@/features/connections/components/stripe-embedded-checkout"
import { noteClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import {
  useConfirmCheckoutMutation,
  useCreateCheckoutMutation,
  usePaymentProvidersQuery,
  usePlansQuery,
  useSubscribeMutation,
} from "@/shared/queries/subscription.query"
import { useSessionStore } from "@/shared/stores/session.store"
import { useUiStore } from "@/shared/stores/ui.store"
import type { CheckoutSession, PaymentProviderId } from "@/shared/types/api"
import type { SubscriptionPlan } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

interface PlansPickerProps {
  selected?: SubscriptionPlan | null
  onPicked?: () => void
}

/**
 * When false (default), plan click goes straight to Paddle — no Stripe|Paddle chooser.
 * Stripe Embedded Checkout helpers stay in this file for a quick re-enable.
 */
const SHOW_PAYMENT_PROVIDER_MODAL = false

function isCheckoutSession(value: unknown): value is CheckoutSession {
  return Boolean(
    value &&
      typeof value === "object" &&
      "sessionId" in value &&
      ("clientSecret" in value || "checkoutUrl" in value || "provider" in value),
  )
}

export function PlansPicker({ selected = null, onPicked }: PlansPickerProps) {
  const { data: catalog } = useCatalogQuery()
  const { data: livePlans } = usePlansQuery()
  const { data: providers } = usePaymentProvidersQuery()
  const createCheckout = useCreateCheckoutMutation()
  const confirmCheckout = useConfirmCheckoutMutation()
  const localSubscribe = useSubscribeMutation()
  const accessToken = useSessionStore((s) => s.accessToken)
  const showToast = useUiStore((state) => state.showToast)
  const openModal = useUiStore((state) => state.openModal)
  const closeModal = useUiStore((state) => state.closeModal)
  const [pending, setPending] = useState(false)

  const sixMonthsPrice =
    livePlans?.find((p) => p.plan === "SIX_MONTHS")?.priceUsd ?? catalog?.prices.six_months ?? 99
  const yearlyPrice =
    livePlans?.find((p) => p.plan === "YEARLY")?.priceUsd ?? catalog?.prices.yearly ?? 149

  const enabled = providers?.enabled ?? []
  const stripeOn = enabled.includes("stripe")
  const paddleOn = enabled.includes("paddle")
  const noProviders = enabled.length === 0

  const finishPaid = useCallback(
    (sessionId: string) => {
      confirmCheckout.mutate(sessionId, {
        onSuccess: () => {
          showToast("Payment received. Plan activated.")
          closeModal()
          onPicked?.()
        },
        onError: (error) => showToast(apiError(error).message),
      })
    },
    [closeModal, confirmCheckout, onPicked, showToast],
  )

  function openStripeCheckout(session: CheckoutSession, plan: SubscriptionPlan) {
    if (!session.clientSecret || !session.publishableKey) {
      showToast("Stripe checkout is missing session secrets.")
      return
    }
    openModal({
      title: plan === "yearly" ? "Pay yearly with card" : "Pay 6 months with card",
      wide: true,
      body: (
        <div className="stack" style={{ gap: 12 }}>
          <p className="muted small">Paid by card via Stripe.</p>
          <StripeEmbeddedCheckout
            clientSecret={session.clientSecret}
            publishableKey={session.publishableKey}
            onComplete={() => finishPaid(session.sessionId)}
          />
        </div>
      ),
      actions: (
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          Cancel
        </button>
      ),
    })
  }

  function openPaddleCheckout(session: CheckoutSession) {
    const token = session.publishableKey?.trim()
    if (!token || !session.sessionId) {
      showToast("Paddle checkout is missing client token or transaction id.")
      return
    }
    try {
      sessionStorage.setItem("relay-paddle-client-token", token)
    } catch {
      // ignore quota / private mode
    }
    closeModal()
    void openPaddleOverlay({
      clientToken: token,
      transactionId: session.sessionId,
      onCompleted: (transactionId) => finishPaid(transactionId),
    }).catch((error: unknown) => {
      showToast(error instanceof Error ? error.message : "Could not open Paddle checkout.")
    })
  }

  function startProviderCheckout(plan: SubscriptionPlan, provider: PaymentProviderId) {
    setPending(true)
    createCheckout.mutate(
      { plan, provider },
      {
        onSuccess: (session) => {
          setPending(false)
          const resolved = (session.provider ?? provider) as PaymentProviderId
          if (resolved === "paddle" || session.mode === "redirect" || session.mode === "paddle_overlay") {
            openPaddleCheckout(session)
            return
          }
          openStripeCheckout(session, plan)
        },
        onError: (error) => {
          setPending(false)
          showToast(apiError(error).message)
        },
      },
    )
  }

  function openPayMethodModal(plan: SubscriptionPlan) {
    const label = plan === "yearly" ? "Yearly · $149" : "6 months · $99"
    openModal({
      title: "Choose how to pay",
      body: (
        <div className="grid gap-3">
          <p className="text-[13px] text-muted-foreground">
            RelayGuy plan: {label}. Stripe stays available; Paddle is Merchant of Record when Stripe is
            restricted.
          </p>
          <div className="grid gap-2.5">
            {stripeOn ? (
              <button
                type="button"
                className={cn(
                  "rounded-[16px] border-[1.5px] border-border bg-card px-4 py-3.5 text-left transition-colors hover:border-border-strong",
                )}
                onClick={() => startProviderCheckout(plan, "stripe")}
              >
                <b className="block text-[15px]">Pay with Stripe</b>
                <small className="mt-0.5 block text-[12.5px] text-muted-foreground">
                  Card checkout stays on RelayGuy.
                </small>
              </button>
            ) : null}
            {paddleOn ? (
              <button
                type="button"
                className={cn(
                  "rounded-[16px] border-[1.5px] border-border bg-card px-4 py-3.5 text-left transition-colors hover:border-border-strong",
                )}
                onClick={() => startProviderCheckout(plan, "paddle")}
              >
                <b className="block text-[15px]">Pay with Paddle</b>
                <small className="mt-0.5 block text-[12.5px] text-muted-foreground">
                  Paddle overlay checkout (Merchant of Record).
                </small>
              </button>
            ) : null}
            {!stripeOn && !paddleOn ? (
              <p className="text-[13px] text-muted-foreground">
                No payment provider is enabled on the server yet.
              </p>
            ) : null}
          </div>
        </div>
      ),
      actions: (
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          Cancel
        </button>
      ),
    })
  }

  function pick(plan: SubscriptionPlan) {
    if (!accessToken) {
      showToast("Sign in to choose a plan.")
      return
    }

    if (stripeOn || paddleOn) {
      if (SHOW_PAYMENT_PROVIDER_MODAL && stripeOn && paddleOn) {
        openPayMethodModal(plan)
        return
      }
      // Prefer Paddle when enabled (hide chooser); Stripe FE path kept for modal/fallback.
      if (paddleOn) {
        startProviderCheckout(plan, "paddle")
        return
      }
      startProviderCheckout(plan, "stripe")
      return
    }

    // Dev fallback when no provider credentials are configured.
    setPending(true)
    if (noProviders) {
      localSubscribe.mutate(plan, {
        onSuccess: (result) => {
          setPending(false)
          if (isCheckoutSession(result)) {
            if (result.provider === "paddle" || result.checkoutUrl) {
              openPaddleCheckout(result)
              return
            }
            openStripeCheckout(result, plan)
            return
          }
          showToast(plan === "yearly" ? "Yearly plan activated." : "6-month plan activated.")
          onPicked?.()
        },
        onError: (error) => {
          setPending(false)
          showToast(apiError(error).message)
        },
      })
      return
    }

    createCheckout.mutate(
      { plan },
      {
        onSuccess: (session) => {
          setPending(false)
          if (session.provider === "paddle" || session.checkoutUrl) {
            openPaddleCheckout(session)
            return
          }
          openStripeCheckout(session, plan)
        },
        onError: () => {
          localSubscribe.mutate(plan, {
            onSuccess: (result) => {
              setPending(false)
              if (isCheckoutSession(result)) {
                openStripeCheckout(result, plan)
                return
              }
              showToast(plan === "yearly" ? "Yearly plan activated." : "6-month plan activated.")
              onPicked?.()
            },
            onError: (error) => {
              setPending(false)
              showToast(apiError(error).message)
            },
          })
        },
      },
    )
  }

  const busy = pending || createCheckout.isPending || confirmCheckout.isPending || localSubscribe.isPending

  return (
    <>
      <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
        <button
          type="button"
          className={cn(
            "relative cursor-pointer rounded-[22px] border-[1.5px] border-border bg-card p-[22px] text-left transition-colors hover:border-border-strong max-md:p-4",
            selected === "six_months" && "border-primary",
          )}
          disabled={busy}
          onClick={() => pick("six_months")}
        >
          <h3>6 months</h3>
          <div className="my-2 text-[26px] font-extrabold tracking-tight">
            ${sixMonthsPrice}{" "}
            <small className="text-[13px] font-medium tracking-normal text-muted-foreground">
              / 6 months
            </small>
          </div>
          <p className="text-[13px] text-muted-foreground">
            No trial. Pay with Paddle. Unlimited products.
          </p>
        </button>
        <button
          type="button"
          className={cn(
            "relative cursor-pointer rounded-[22px] border-[1.5px] border-border bg-card p-[22px] text-left transition-colors hover:border-border-strong max-md:p-4",
            selected === "yearly" && "border-primary",
          )}
          disabled={busy}
          onClick={() => pick("yearly")}
        >
          <span className={cn(protoChip({ variant: "mint" }), "absolute top-3 right-3 max-md:top-3 max-md:right-3")}>
            <ChipDot />
            Best value
          </span>
          <h3 className="pr-24">Yearly</h3>
          <div className="my-2 text-[26px] font-extrabold tracking-tight">
            ${yearlyPrice}{" "}
            <small className="text-[13px] font-medium tracking-normal text-muted-foreground">
              / year
            </small>
          </div>
          <p className="text-[13px] text-muted-foreground">
            Same everything, one payment. No trial.
          </p>
        </button>
      </div>
      <p className={cn(noteClass, "mt-3")}>
        <ShieldIcon className="size-4 shrink-0" />
        <span>
          AI usage runs on your own keys at the providers’ prices. Marketplace fees are theirs.
          RelayGuy’s price is only RelayGuy — paid via Paddle.
        </span>
      </p>
    </>
  )
}
