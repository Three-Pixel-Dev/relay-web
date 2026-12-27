import axios from "axios"

import { apiClient } from "@/app/api/client"
import { browserSubmitClock } from "@/util/client-clock"
import type {
  CheckoutSession,
  PaymentProviderId,
  PaymentProviders,
  PlanOption,
  SubscriptionDetail,
} from "@/shared/types/api"
import type { SubscriptionPlan } from "@/shared/types/relay"

export function toApiPlan(plan: SubscriptionPlan): "SIX_MONTHS" | "YEARLY" {
  return plan === "yearly" ? "YEARLY" : "SIX_MONTHS"
}

export function fromApiPlan(plan: string | null | undefined): SubscriptionPlan | null {
  if (!plan) return null
  if (plan === "YEARLY" || plan === "yearly") return "yearly"
  if (plan === "SIX_MONTHS" || plan === "six_months" || plan === "monthly") return "six_months"
  return null
}

export async function listPlans() {
  const { data } = await apiClient.get<PlanOption[]>("/subscription/plans")
  return data
}

export async function listPaymentProviders() {
  const { data } = await apiClient.get<PaymentProviders>("/subscription/providers")
  return data
}

export async function getCurrentSubscription(): Promise<SubscriptionDetail | null> {
  try {
    const { data } = await apiClient.get<SubscriptionDetail>("/subscription/me")
    return data
  } catch (error) {
    // 404 means "No active subscription" — a valid empty state, not an error.
    // Returning null lets react-query update its data on refetch instead of
    // keeping the previous (stale) subscription.
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

export async function createCheckout(plan: SubscriptionPlan, provider?: PaymentProviderId) {
  const { data } = await apiClient.post<CheckoutSession>("/subscription/checkout", {
    plan: toApiPlan(plan),
    ...(provider ? { provider } : {}),
  })
  return data
}

export async function confirmCheckout(sessionId: string) {
  const clock = browserSubmitClock()
  const { data } = await apiClient.post<SubscriptionDetail>("/subscription/checkout/confirm", {
    sessionId,
    timezone: clock.timezone,
    localDateTime: clock.localDateTime,
  })
  return data
}

/** Dev fallback when Stripe is not configured on the server. */
export async function subscribe(plan: SubscriptionPlan) {
  const clock = browserSubmitClock()
  const { data } = await apiClient.post<SubscriptionDetail>("/subscription/subscribe", {
    plan: toApiPlan(plan),
    timezone: clock.timezone,
    localDateTime: clock.localDateTime,
  })
  return data
}

export async function cancelSubscription() {
  const { data } = await apiClient.post<SubscriptionDetail>("/subscription/cancel")
  return data
}

export async function resumeSubscription() {
  const { data } = await apiClient.post<SubscriptionDetail>("/subscription/resume")
  return data
}

export async function subscriptionHistory() {
  const { data } = await apiClient.get<SubscriptionDetail[]>("/subscription/history")
  return data
}
