import { useQuery } from "@tanstack/react-query"

import { getStorefront } from "@/shared/services/public.service"

export const publicKeys = {
  storefront: ["storefront"] as const,
}

export function useStorefrontQuery() {
  return useQuery({
    queryKey: publicKeys.storefront,
    queryFn: getStorefront,
    retry: 1,
  })
}
