import { useQuery } from "@tanstack/react-query"

import { getTrendingIdeas } from "@/shared/services/trending.service"

export const trendingKeys = {
  all: ["trending-ideas"] as const,
}

export function useTrendingIdeasQuery(enabled: boolean) {
  return useQuery({
    queryKey: trendingKeys.all,
    queryFn: getTrendingIdeas,
    enabled,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })
}
