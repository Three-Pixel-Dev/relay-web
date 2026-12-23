import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ShieldIcon } from "lucide-react"
import { useSearchParams } from "react-router"

import { ChipDot } from "@/components/common/spin"
import { PlansPicker } from "@/components/common/plans-picker"
import { ServiceMark } from "@/components/common/service-mark"
import { BillingPanel } from "@/features/connections/components/billing-panel"
import { openConnectModal } from "@/features/connections/components/connect-modal"
import { openPaddleOverlay } from "@/features/connections/lib/paddle-checkout"
import { cardClass, noteClass, protoBtn, protoChip } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useCatalogQuery } from "@/shared/queries/catalog.query"
import { partnersKeys } from "@/shared/queries/partners.query"
import {
  refreshBilling,
  useConfirmCheckoutMutation,
  usePaymentProvidersQuery,
} from "@/shared/queries/subscription.query"
import {
  useDisconnectServiceMutation,
  useWorkspaceQuery,
  workspaceKeys,
} from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { ServiceCatalogItem } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

function readSession(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? ""
  } catch {
    return ""
  }
}

const GROUPS = ["Sell", "Outreach", "Reach", "Leads", "AI (your keys)"] as const

export function ConnectionsPage() {
  const { data: catalog } = useCatalogQuery()
  const { data: workspace } = useWorkspaceQuery()
  const disconnect = useDisconnectServiceMutation()
  const showToast = useUiStore((state) => state.showToast)
  const queryClient = useQueryClient()
  const confirmCheckout = useConfirmCheckoutMutation()
  const { data: paymentProviders } = usePaymentProvidersQuery()
  const [searchParams, setSearchParams] = useSearchParams()
  const gmailResult = searchParams.get("gmail")
  const paddleResult = searchParams.get("paddle")
  const stripeResult = searchParams.get("stripe")
  const paddleTxn = searchParams.get("_ptxn")

  useEffect(() => {
    if (!gmailResult) return
    if (gmailResult === "connected") {
      showToast("Gmail connected. Outreach now sends from your own mailbox.")
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all })
      void queryClient.invalidateQueries({ queryKey: partnersKeys.all })
    } else {
      showToast("Gmail connection was cancelled or failed. Try again.")
    }
    setSearchParams({}, { replace: true })
  }, [gmailResult, queryClient, setSearchParams, showToast])

  useEffect(() => {
    if (!paddleResult && !stripeResult) return
    if (paddleResult === "success" || stripeResult === "success") {
      showToast("Payment received. Refreshing your plan…")
      const txnId = readSession("relay-paddle-txn-id")
      const finish = () => {
        void refreshBilling(queryClient).then(() => {
          showToast("Plan updated.")
        })
      }
      // Paddle successUrl often lands here before confirm — activate then refetch all billing queries.
      if (paddleResult === "success" && txnId.startsWith("txn_")) {
        confirmCheckout.mutate(txnId, {
          onSuccess: finish,
          onError: () => {
            // Webhook may still activate; refetch a few times.
            finish()
            window.setTimeout(() => void refreshBilling(queryClient), 1500)
            window.setTimeout(() => void refreshBilling(queryClient), 4000)
          },
        })
      } else {
        finish()
        window.setTimeout(() => void refreshBilling(queryClient), 1500)
      }
    } else if (paddleResult === "cancel" || stripeResult === "cancel") {
      showToast("Checkout cancelled.")
    }
    setSearchParams({}, { replace: true })
  }, [confirmCheckout, paddleResult, queryClient, setSearchParams, showToast, stripeResult])

  // Paddle default payment link returns here with ?_ptxn=txn_… — open overlay via Paddle.js.
  useEffect(() => {
    if (!paddleTxn?.startsWith("txn_")) return
    let token = paymentProviders?.paddleClientToken?.trim() ?? ""
    if (!token) {
      token = readSession("relay-paddle-client-token")
    }
    if (!token) {
      // Wait until providers load (token comes from API) before giving up.
      if (!paymentProviders) return
      showToast("Open Pay with Paddle again to finish checkout (missing Paddle.js token).")
      setSearchParams({}, { replace: true })
      return
    }
    void openPaddleOverlay({
      clientToken: token,
      transactionId: paddleTxn,
      onCompleted: (transactionId) => {
        confirmCheckout.mutate(transactionId, {
          onSuccess: () => {
            showToast("Payment received. Plan activated.")
            void refreshBilling(queryClient)
          },
          onError: (error) => showToast(apiError(error).message),
        })
      },
    }).catch((error: unknown) => {
      showToast(error instanceof Error ? error.message : "Could not open Paddle checkout.")
    })
    setSearchParams({}, { replace: true })
  }, [confirmCheckout, paddleTxn, paymentProviders, queryClient, setSearchParams, showToast])

  if (!catalog || !workspace) return null

  const services = catalog.services

  return (
    <>
      <h1 className="mb-1.5 text-[32px] max-md:text-[26px]">Connections</h1>
      <p className="mb-[22px] text-muted-foreground max-md:mb-4 max-md:text-[13px]">
        RelayGuy works through your accounts. Connect once; every product uses them.
      </p>
      <div className={cn(cardClass, "mb-[22px] max-md:p-4")}>
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div>
            <h3>RelayGuy plan</h3>
            <p className="text-[13px] text-muted-foreground">
              {workspace.sub
                ? workspace.sub === "yearly"
                  ? "$149 / year · no trial"
                  : "$99 / 6 months · no trial"
                : "Not started"}
            </p>
          </div>
          {workspace.sub ? (
            <span className={protoChip({ variant: "mint" })}>
              <ChipDot />
              Active
            </span>
          ) : null}
        </div>
        <div className="mt-3.5">
          <PlansPicker selected={workspace.sub} />
        </div>
        <BillingPanel />
      </div>
      {GROUPS.map((group) => (
        <ServiceGroup
          key={group}
          title={group}
          services={services.filter((service) => service.group === group)}
          connected={workspace.services}
          onConnect={openConnectModal}
          onRemove={(id, name) =>
            disconnect.mutate(id, {
              onSuccess: () => showToast(`${name} removed.`),
            })
          }
        />
      ))}
      <p className={cn(noteClass, "mt-[18px] max-md:items-start")}>
        <ShieldIcon className="mt-0.5 size-4 shrink-0" />
        <span className="min-w-0 wrap-break-word">
          Keys and OAuth tokens are stored for your account. Every action is logged on the product
          thread. Marketplace fees belong to the connected providers.
        </span>
      </p>
    </>
  )
}

interface ServiceGroupProps {
  title: string
  services: ServiceCatalogItem[]
  connected: Record<string, { status: string; label: string }>
  onConnect: (service: ServiceCatalogItem) => void
  onRemove: (id: string, name: string) => void
}

function ServiceGroup({ title, services, connected, onConnect, onRemove }: ServiceGroupProps) {
  return (
    <>
      <h3 className="mt-[22px] mb-2.5">{title}</h3>
      <div className="grid gap-3.5">
        {services.map((service) => {
          const link = connected[service.id]
          const on = link?.status === "connected"
          return (
            <div
              className="flex min-w-0 gap-3 overflow-hidden rounded-lg border border-border bg-card p-3.5 md:p-4"
              key={service.id}
            >
              <ServiceMark service={service} size={44} />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="min-w-0">
                  <b className="flex flex-wrap items-center gap-1.5 text-[15px] leading-tight">
                    <span>{service.name}</span>
                    {service.main ? (
                      <span className={protoChip({ variant: "sun" })}>Main store</span>
                    ) : null}
                  </b>
                  <small className="mt-0.5 block text-[12.5px] leading-snug wrap-break-word text-muted-foreground">
                    {service.does}
                  </small>
                  <small className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">
                    {service.price}
                  </small>
                </div>
                <div className="flex min-w-0 items-center gap-2">
                  {service.comingSoon ? (
                    <span className={protoChip()}>Coming soon</span>
                  ) : on ? (
                    <>
                      <span
                        className={cn(
                          protoChip({ variant: "mint" }),
                          "min-w-0 flex-1 overflow-hidden"
                        )}
                        title={link.label}
                      >
                        <ChipDot />
                        <span className="min-w-0 truncate">{link.label}</span>
                      </span>
                      <button
                        type="button"
                        className={cn(
                          protoBtn({ variant: "ghost" }),
                          "shrink-0 max-md:px-3.5 max-md:py-2"
                        )}
                        onClick={() => onRemove(service.id, service.name)}
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className={cn(protoBtn({ variant: "soft" }), "shrink-0 max-md:px-3.5 max-md:py-2")}
                      onClick={() => onConnect(service)}
                    >
                      {service.kind === "oauth" ? "Connect" : "Add key"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
