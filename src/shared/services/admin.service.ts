import { apiClient } from "@/app/api/client"

export interface AdminSubscriberRow {
  userId: number
  name: string
  email: string
  googleLinked: boolean
  joinedAt: string | null
  subscriptionCount: number
  latestSubscriptionId: number | null
  plan: string
  status: string
  cancelAtPeriodEnd: boolean
  currentPeriodEnd: string | null
  canceledAt: string | null
}

export interface AdminSubscribersResponse {
  items: AdminSubscriberRow[]
  total: number
  page: number
  size: number
  totalPages: number
  summary: {
    total: number
    active: number
    trialing: number
    pastDue: number
    canceled: number
    expired: number
  }
}

export interface AdminSubscriptionHistoryItem {
  subscriptionId: number
  plan: string
  status: string
  cancelAtPeriodEnd: boolean
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  canceledAt: string | null
  createdAt: string | null
}

export interface AdminSubscriberDetail {
  userId: number
  name: string
  email: string
  googleLinked: boolean
  joinedAt: string | null
  current: AdminSubscriberRow
  history: AdminSubscriptionHistoryItem[]
}

export interface AdminMetrics {
  subscribers: number
  productsBuilt: number
  fromSourcesRate: string
  listedRate: string
  firstSaleRate: string
  outreachSent: number
  replyRate: string
  partnerLive: number
}

export async function getAdminMetrics() {
  const { data } = await apiClient.get<AdminMetrics>("/admin/metrics")
  return data
}

export async function getAdminSubscribers(params: {
  q?: string
  status?: string
  plan?: string
  page?: number
  size?: number
}) {
  const { data } = await apiClient.get<AdminSubscribersResponse>("/admin/subscribers", {
    params,
  })
  return data
}

export async function getAdminSubscriberDetail(userId: string | number) {
  const { data } = await apiClient.get<AdminSubscriberDetail>(
    `/admin/subscribers/${userId}`
  )
  return data
}
