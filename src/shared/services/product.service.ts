import { apiClient } from "@/app/api/client"
import type { CreatorEntry } from "@/lib/creator-list"
import type {
  AffiliateCreator,
  AffiliateCreatorPage,
  ChannelWeekPlan,
  CreateProductInput,
  FastEstimateResponse,
  FastReopenStep,
  ListingDraftResponse,
  Product,
  ProductSelectionResponse,
  PostedPin,
  PromoPlatform,
  PromoPin,
  SourceItem,
  WhopAccessLinkSyncResponse,
  WhopDraftResponse,
} from "@/shared/types/relay"

export async function listProducts() {
  const { data } = await apiClient.get<Product[]>("/products")
  return data
}

export async function getProduct(id: string) {
  const { data } = await apiClient.get<Product>(`/products/${id}`)
  return data
}

export async function createProduct(input: CreateProductInput) {
  const allSources = input.sources ?? []
  const realFiles = allSources
    .filter((s) => s.kind === "file" && s.file instanceof File)
    .map((s) => s.file as File)
  const linkAndSampleSources = allSources
    .filter((s) => !(s.kind === "file" && s.file instanceof File))
    .map(({ file: _file, ...rest }) => rest)

  const { data } = await apiClient.post<Product>("/products", {
    ...input,
    sources: linkAndSampleSources,
    pendingFilesCount: realFiles.length,
  })

  if (realFiles.length > 0) {
    return await uploadProductSources(data.id, realFiles)
  }
  return data
}

export async function getFastEstimate(hasSources: boolean) {
  const { data } = await apiClient.get<FastEstimateResponse>("/products/fast-estimate", {
    params: { hasSources },
  })
  return data
}

export async function reopenFast(id: string, step: FastReopenStep) {
  const { data } = await apiClient.post<Product>(`/products/${id}/fast/reopen`, { step })
  return data
}

export async function deleteProduct(id: string) {
  await apiClient.delete(`/products/${id}`)
}

export async function renameProduct(id: string, name: string) {
  const { data } = await apiClient.patch<Product>(`/products/${id}/name`, { name })
  return data
}

export async function uploadProductSources(id: string, files: File[]) {
  const formData = new FormData()
  for (const file of files) {
    formData.append("files", file)
  }
  const { data } = await apiClient.post<Product>(`/products/${id}/sources/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data
}

export async function addProductSources(id: string, sources: SourceItem[]) {
  const realFiles = sources
    .filter((s) => s.kind === "file" && s.file instanceof File)
    .map((s) => s.file as File)
  const linkAndSampleSources = sources
    .filter((s) => !(s.kind === "file" && s.file instanceof File))
    .map(({ file: _file, ...rest }) => rest)

  let latest: Product | null = null
  if (linkAndSampleSources.length > 0) {
    const { data } = await apiClient.post<Product>(`/products/${id}/sources`, {
      sources: linkAndSampleSources,
    })
    latest = data
  }
  if (realFiles.length > 0) {
    latest = await uploadProductSources(id, realFiles)
  }
  if (latest) return latest
  return await getProduct(id)
}

export async function removeProductSource(id: string, sourceId: string) {
  const { data } = await apiClient.delete<Product>(`/products/${id}/sources/${sourceId}`)
  return data
}

export async function reingestProductSources(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/sources/reingest`)
  return data
}

export async function proceedProduct(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/proceed`)
  return data
}

export async function continueDespiteQuality(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/quality/continue`)
  return data
}

export async function approveProductStep(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/approve`)
  return data
}

export async function patchProductPocket(id: string, pocketId: string) {
  const { data } = await apiClient.patch<ProductSelectionResponse>(`/products/${id}/pocket`, {
    pocketId: Number(pocketId),
  })
  return data
}

export async function patchProductType(id: string, typeId: string) {
  const { data } = await apiClient.patch<ProductSelectionResponse>(`/products/${id}/type`, {
    typeId,
  })
  return data
}

export async function choosePocket(id: string, pocketId: string) {
  return patchProductPocket(id, pocketId)
}

export async function chooseType(id: string, typeId: string) {
  return patchProductType(id, typeId)
}

export async function addSection(id: string, title: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/sections`, { title })
  return data
}

export async function removeSection(id: string, sectionId: string) {
  const { data } = await apiClient.delete<Product>(`/products/${id}/sections/${sectionId}`)
  return data
}

export async function regenerateSection(id: string, sectionId: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/sections/${sectionId}/regenerate`)
  return data
}

export async function updateBrand(
  id: string,
  input: { title?: string; authorName?: string; cover?: number }
) {
  const { data } = await apiClient.patch<Product>(`/products/${id}/brand`, input)
  return data
}

export async function suggestProductChange(id: string, text: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/suggest`, { text })
  return data
}

export async function cancelProduct(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/cancel`)
  return data
}

export async function resumeProduct(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/resume`)
  return data
}

export interface PublishToWhopInput {
  price: number
  title?: string
  headline?: string
  description?: string
  affiliatePercent?: number
  /** Base64 PNG of the template cover, sent only when no generated cover image exists. */
  templateCoverPng?: string
}

export interface SaveWhopDraftInput {
  price?: number
  currency?: string
  title?: string
  headline?: string
  description?: string
  affiliatePercent?: number
}

export async function getWhopDraft(id: string) {
  const { data } = await apiClient.get<WhopDraftResponse>(`/whop/products/${id}/draft`)
  return data
}

export async function saveWhopDraft(id: string, input: SaveWhopDraftInput) {
  const { data } = await apiClient.put<WhopDraftResponse>(`/whop/products/${id}/draft`, input)
  return data
}

export async function generateListingDraft(id: string) {
  const { data } = await apiClient.post<ListingDraftResponse>(`/products/${id}/listing-draft`)
  return data
}

export async function publishToWhop(id: string, input: PublishToWhopInput) {
  const { data } = await apiClient.post<Product>(`/whop/products/${id}/publish`, input)
  return data
}

export async function syncWhopAccessLink(id: string) {
  const { data } = await apiClient.post<WhopAccessLinkSyncResponse>(
    `/whop/products/${id}/access-link/sync`
  )
  return data
}

export async function turnOnDistributeChannel(
  id: string,
  channel: string,
  titles?: { titleA: string; titleB: string },
) {
  const url = `/products/${id}/distribute/${channel}/on`
  const { data } = titles
    ? await apiClient.post<Product>(url, titles)
    : await apiClient.post<Product>(url)
  return data
}

export async function turnOffDistributeChannel(id: string, channel: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/distribute/${channel}/off`)
  return data
}

export async function getAffiliateCreators(id: string, query: string, before: number | null) {
  const { data } = await apiClient.get<AffiliateCreatorPage>(
    `/products/${id}/distribute/affiliates/creators`,
    { params: { query: query || undefined, before: before ?? undefined } }
  )
  return data
}

/** Changes the affiliate commission here and, once the product is live, on Whop. */
export async function updateAffiliateRate(id: string, percent: number) {
  const { data } = await apiClient.put<{ percent: number }>(
    `/products/${id}/distribute/affiliates/rate`,
    { percent }
  )
  return data
}

/** Adds creators the seller already knows; those in the list already are skipped. */
export async function addAffiliateCreators(id: string, creators: CreatorEntry[]) {
  const { data } = await apiClient.post<{ added: number; skipped: number }>(
    `/products/${id}/distribute/affiliates/creators`,
    { creators }
  )
  return data
}

export async function findMoreAffiliateCreators(id: string) {
  const { data } = await apiClient.post<AffiliateCreatorPage>(
    `/products/${id}/distribute/affiliates/creators/find`
  )
  return data
}

export async function createAffiliateLink(id: string, creatorId: number) {
  const { data } = await apiClient.post<AffiliateCreator>(
    `/products/${id}/distribute/affiliates/creators/${creatorId}/link`
  )
  return data
}

export async function getDistributeWeekPlan(id: string) {
  const { data } = await apiClient.get<ChannelWeekPlan[]>(`/products/${id}/distribute/week`)
  return data
}

export async function getPostedPins(id: string) {
  const { data } = await apiClient.get<PostedPin[]>(`/products/${id}/distribute/pins`)
  return data
}

export async function approveDistributeWeek(id: string, channels: string[]) {
  const { data } = await apiClient.post<Product>(`/products/${id}/distribute/week`, { channels })
  return data
}

export async function startPromote(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/promote/start`)
  return data
}

export async function approvePromote(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/promote/approve`)
  return data
}

export async function redoPromote(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/promote/redo`)
  return data
}

export async function retryFailedPromote(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/promote/retry-failed`)
  return data
}

export interface SchedulePromoteInput {
  platforms?: PromoPlatform[]
  startDate?: string
  time?: string
  timezone?: string
}

export interface UpdatePromoVideoInput {
  title?: string
  caption?: string
}

export async function schedulePromote(id: string, options?: SchedulePromoteInput) {
  const url = `/products/${id}/promote/schedule`
  const { data } = options
    ? await apiClient.post<Product>(url, options)
    : await apiClient.post<Product>(url)
  return data
}

export async function cancelPromoteSchedule(id: string) {
  const { data } = await apiClient.post<Product>(`/products/${id}/promote/schedule/cancel`)
  return data
}

export async function updatePromoVideo(
  id: string,
  assetId: string,
  input: UpdatePromoVideoInput
) {
  const { data } = await apiClient.patch<Product>(
    `/products/${id}/promote/videos/${assetId}`,
    input
  )
  return data
}

export async function retryPromoPost(id: string, assetId: string) {
  const { data } = await apiClient.post<Product>(
    `/products/${id}/promote/videos/${assetId}/retry-post`
  )
  return data
}

export async function generatePromotePins(id: string, regenerate?: boolean) {
  const { data } = await apiClient.post<Product>(
    `/products/${id}/promote/pins/generate`,
    undefined,
    { params: regenerate ? { regenerate: true } : undefined }
  )
  return data
}

export async function getPromotePins(id: string) {
  const { data } = await apiClient.get<PromoPin[]>(`/products/${id}/promote/pins`)
  return data
}

export async function downloadProductFile(
  productId: string,
  fileId: string,
  fallbackFilename = "download"
) {
  const response = await apiClient.get<Blob>(`/products/${productId}/files/${fileId}/download`, {
    responseType: "blob",
  })
  const disposition = String(response.headers?.["content-disposition"] ?? "")
  const match = disposition.match(/filename="?([^";]+)"?/i)
  const filename = match?.[1] || fallbackFilename
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data])
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
