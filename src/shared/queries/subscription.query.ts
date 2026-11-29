import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { authKeys } from "@/shared/queries/auth.query"
import { workspaceKeys } from "@/shared/queries/workspace.query"
import * as subscriptionService from "@/shared/services/subscription.service"
import type { PaymentProviderId } from "@/shared/types/api"
import type { SubscriptionPlan } from "@/shared/types/relay"
import { useSessionStore } from "@/shared/stores/session.store"

export const subscriptionKeys = {
  plans: ["subscription", "plans"] as const,
  providers: ["subscription", "providers"] as const,
  current: ["subscription", "current"] as const,
  history: ["subscription", "history"] as const,
}

export function usePlansQuery() {
  return useQuery({
    queryKey: subscriptionKeys.plans,
    queryFn: subscriptionService.listPlans,
    staleTime: 60_000,
  })
}

export function usePaymentProvidersQuery() {
  return useQuery({
    queryKey: subscriptionKeys.providers,
    queryFn: subscriptionService.listPaymentProviders,
    staleTime: 60_000,
  })
}

export function useCurrentSubscriptionQuery(enabled = true) {
  const accessToken = useSessionStore((s) => s.accessToken)
  return useQuery({
    queryKey: subscriptionKeys.current,
    queryFn: subscriptionService.getCurrentSubscription,
    enabled: enabled && Boolean(accessToken),
    retry: false,
  })
}

export function useSubscriptionHistoryQuery(enabled = true) {
  const accessToken = useSessionStore((s) => s.accessToken)
  return useQuery({
    queryKey: subscriptionKeys.history,
    queryFn: subscriptionService.subscriptionHistory,
    enabled: enabled && Boolean(accessToken),
    retry: false,
  })
}

/** Invalidate + refetch plan/billing UI (Connections header, BillingPanel, topbar). */
export async function refreshBilling(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: subscriptionKeys.current }),
    queryClient.invalidateQueries({ queryKey: subscriptionKeys.history }),
    queryClient.invalidateQueries({ queryKey: authKeys.me }),
    queryClient.invalidateQueries({ queryKey: workspaceKeys.all }),
  ])
  await Promise.all([
    queryClient.refetchQueries({ queryKey: subscriptionKeys.current }),
    queryClient.refetchQueries({ queryKey: subscriptionKeys.history }),
    queryClient.refetchQueries({ queryKey: authKeys.me }),
    queryClient.refetchQueries({ queryKey: workspaceKeys.all }),
  ])
}

function invalidateBilling(queryClient: ReturnType<typeof useQueryClient>) {
  void refreshBilling(queryClient)
}

export function useCreateCheckoutMutation() {
  return useMutation({
    mutationFn: ({
      plan,
      provider,
    }: {
      plan: SubscriptionPlan
      provider?: PaymentProviderId
    }) => subscriptionService.createCheckout(plan, provider),
  })
}

export function useConfirmCheckoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: string) => subscriptionService.confirmCheckout(sessionId),
    onSuccess: () => invalidateBilling(queryClient),
  })
}

/** Local free activate when Stripe keys are not set on the server. */
export function useSubscribeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (plan: SubscriptionPlan) => subscriptionService.subscribe(plan),
    onSuccess: () => invalidateBilling(queryClient),
  })
}

export function useCancelSubscriptionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: subscriptionService.cancelSubscription,
    onSuccess: () => invalidateBilling(queryClient),
  })
}

export function useResumeSubscriptionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: subscriptionService.resumeSubscription,
    onSuccess: () => invalidateBilling(queryClient),
  })
}
