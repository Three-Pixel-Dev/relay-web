import { apiClient } from "@/app/api/client"

export interface TrendingIdea {
  title: string
  stats: string
}

export interface TrendingIdeas {
  ideas: TrendingIdea[]
  updatedAt: string | null
}

export async function getTrendingIdeas() {
  const { data } = await apiClient.get<TrendingIdeas>("/trending-ideas")
  return data
}
