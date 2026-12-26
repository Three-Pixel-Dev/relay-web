import { apiClient } from "@/app/api/client"

export interface PublicProductPage {
  title: string
  author: string
  preview: string
  contents: string[]
  checkoutUrl: string | null
  sample: boolean
  sampleUrl: string | null
  coverUrl?: string | null
}

export interface StorefrontItem {
  productId: number
  title: string
  author: string
  /** Counted link: open it as a plain address so the click is recorded. */
  link: string
  coverUrl?: string | null
  preview?: string
}

export interface Storefront {
  week: string
  items: StorefrontItem[]
}

const BASE = "/public/distribute"

export async function getPublicProduct(id: string, src?: string) {
  const { data } = await apiClient.get<PublicProductPage>(`${BASE}/products/${id}`, {
    params: src ? { src } : undefined,
  })
  return data
}

export async function signupForSample(id: string, email: string, source?: string) {
  await apiClient.post(`${BASE}/products/${id}/signup`, { email, consent: true, source })
}

export async function getStorefront() {
  const { data } = await apiClient.get<Storefront>(`${BASE}/storefront`)
  return data
}

export async function subscribeWeekly(email: string) {
  await apiClient.post(`${BASE}/storefront/subscribe`, { email, consent: true })
}

export async function confirmEmail(token: string) {
  const { data } = await apiClient.post<{ productId: number; sampleUrl: string }>(
    `${BASE}/email/confirm/${token}`
  )
  return data
}

export async function unsubscribeEmail(token: string) {
  await apiClient.post(`${BASE}/email/unsubscribe/${token}`)
}
