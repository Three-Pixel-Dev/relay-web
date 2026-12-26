import { useQuery } from "@tanstack/react-query"

import {
  getPublicProduct,
  getStorefront,
} from "@/shared/services/public.service"

export const publicKeys = {
  storefront: ["storefront"] as const,
  product: (id: string, src?: string) => ["public-product", id, src] as const,
}

export function useStorefrontQuery() {
  return useQuery({
    queryKey: publicKeys.storefront,
    queryFn: getStorefront,
    retry: 1,
  })
}

/** Each load counts as a view on the server, so it is asked for once and never refreshed. */
export function usePublicProductQuery(id: string, src?: string) {
  return useQuery({
    queryKey: publicKeys.product(id, src),
    queryFn: () => getPublicProduct(id, src),
    retry: false,
    staleTime: Infinity,
  })
}
