import { useQuery } from "@tanstack/react-query"

import {
  getAdminMetrics,
  getAdminSubscriberDetail,
  getAdminSubscribers,
} from "@/shared/services/admin.service"

export const adminKeys = {
  all: ["admin"] as const,
  metrics: () => [...adminKeys.all, "metrics"] as const,
  subscribers: (params: Record<string, unknown>) =>
    [...adminKeys.all, "subscribers", params] as const,
  subscriberDetail: (userId: string | number) =>
    [...adminKeys.all, "subscriber", userId] as const,
}

export function useAdminMetricsQuery() {
  return useQuery({
    queryKey: adminKeys.metrics(),
    queryFn: getAdminMetrics,
  })
}

export function useAdminSubscribersQuery(params: {
  q?: string
  status?: string
  plan?: string
  page?: number
  size?: number
}) {
  return useQuery({
    queryKey: adminKeys.subscribers(params),
    queryFn: () => getAdminSubscribers(params),
  })
}

export function useAdminSubscriberDetailQuery(userId: string | number) {
  return useQuery({
    queryKey: adminKeys.subscriberDetail(userId),
    queryFn: () => getAdminSubscriberDetail(userId),
    enabled: Boolean(userId),
  })
}
