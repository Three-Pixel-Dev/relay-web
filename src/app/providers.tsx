import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { openPlanPicker } from "@/lib/require-sub"
import { subscriptionKeys } from "@/shared/queries/subscription.query"
import { workspaceKeys } from "@/shared/queries/workspace.query"

import type { ReactNode } from "react"

const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      if (openPlanPicker(error)) {
        void queryClient.invalidateQueries({ queryKey: workspaceKeys.all })
        void queryClient.invalidateQueries({ queryKey: subscriptionKeys.current })
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
})

interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
