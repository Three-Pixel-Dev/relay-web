import { useEffect } from "react"
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import axios from "axios"

import type { CreatorEntry } from "@/lib/creator-list"
import { subscribeProductEvents } from "@/shared/services/product-events"
import {
  addAffiliateCreators,
  addProductSources,
  addSection,
  approveDistributeWeek,
  approveProductStep,
  approvePromote,
  cancelProduct,
  cancelPromoteSchedule,
  continueDespiteQuality,
  createAffiliateLink,
  createProduct,
  deleteProduct,
  findMoreAffiliateCreators,
  generateListingDraft,
  generatePromotePins,
  getAffiliateCreators,
  getDistributeWeekPlan,
  getFastEstimate,
  getPostedPins,
  getProduct,
  getPromotePins,
  getWhopDraft,
  listProducts,
  patchProductPocket,
  patchProductType,
  proceedProduct,
  publishToWhop,
  redoPromote,
  regenerateSection,
  reingestProductSources,
  removeProductSource,
  removeSection,
  renameProduct,
  reopenFast,
  resumeProduct,
  retryFailedPromote,
  retryPromoPost,
  saveWhopDraft,
  schedulePromote,
  startPromote,
  suggestProductChange,
  syncWhopAccessLink,
  turnOffDistributeChannel,
  turnOnDistributeChannel,
  updateAffiliateRate,
  updateBrand,
  updatePromoVideo,
  type SaveWhopDraftInput,
  type SchedulePromoteInput,
  type UpdatePromoVideoInput,
} from "@/shared/services/product.service"
import type { PublishToWhopInput } from "@/shared/services/product.service"
import { useUiStore } from "@/shared/stores/ui.store"
import type {
  CreateProductInput,
  FastReopenStep,
  Product,
  ProductSelectionResponse,
  SourceItem,
  StepStatus,
  WhopDraftResponse,
} from "@/shared/types/relay"

export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  detail: (id: string) => [...productKeys.all, "detail", id] as const,
  weekPlan: (id: string) => [...productKeys.all, "week-plan", id] as const,
  postedPins: (id: string) => [...productKeys.all, "posted-pins", id] as const,
  whopDraft: (id: string) => [...productKeys.detail(id), "whop-draft"] as const,
  affiliateCreators: (id: string) => [...productKeys.all, "affiliate-creators", id] as const,
}

// Last time each product's `updated` value / current step status was first
// seen, for the fast-gap poll cutoff (stop polling once the server has handed
// over to the user).
const lastProductChange = new Map<string, { updated: string; status: StepStatus; at: number }>()

export function useProductsQuery() {
  return useQuery({
    queryKey: productKeys.lists(),
    queryFn: listProducts,
  })
}

export function useProductQuery(id: string | undefined, pollFastGaps = false) {
  return useQuery({
    queryKey: productKeys.detail(id ?? ""),
    queryFn: () => getProduct(id!),
    enabled: Boolean(id),
    // Fast mode: between automatic steps the SSE stream has closed and the
    // current step sits at review/todo until the server advances it. Poll
    // briefly so the next "running" step is picked up and SSE resubscribes.
    // Only the build page opts in; other pages keep the previous behaviour.
    // Stop once the product has not changed for 60s (handed to the user).
    refetchInterval: (query) => {
      if (!pollFastGaps) return false
      const product = query.state.data as Product | undefined
      if (!product || product.stage !== "build") return false
      const status = product.steps[product.cur]?.status
      // Running steps are driven by SSE, but a dropped stream or a
      // running -> running step change would otherwise leave the page stale.
      // Poll as a safety net; the 60 s cutoff below is only for review/todo.
      // This applies to guided mode too, not just fast mode.
      if (status === "running") {
        lastProductChange.set(product.id, { updated: product.updated, status, at: Date.now() })
        return 10000
      }
      if (product.mode !== "fast") return false
      if (status !== "todo" && status !== "review") return false
      if (product.cur > 3 && !(product.cur <= 6 && status === "todo")) return false
      const seen = lastProductChange.get(product.id)
      if (!seen || seen.updated !== product.updated || seen.status !== status) {
        lastProductChange.set(product.id, { updated: product.updated, status, at: Date.now() })
      } else if (Date.now() - seen.at > 60_000) {
        return false
      }
      return 2500
    },
    refetchIntervalInBackground: false,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status
        if (status === 401 || status === 403 || status === 404) return false
      }
      return failureCount < 2
    },
  })
}

export function useProductEvents(id: string | undefined, isRunning: boolean, stepIndex?: number) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!id || !isRunning) return

    const unsubscribe = subscribeProductEvents(id, {
      onSnapshot: (snapshot) => {
        queryClient.setQueryData(productKeys.detail(id), snapshot)
      },
      onProgress: ({ progress, stepStatus }) => {
        queryClient.setQueryData<Product>(productKeys.detail(id), (prev) => {
          if (!prev) return prev
          const cur = prev.cur
          const nextSteps = prev.steps.map((step, idx) =>
            idx === cur
              ? {
                  ...step,
                  status: stepStatus ?? "running",
                  progress,
                }
              : step
          )
          return {
            ...prev,
            steps: nextSteps,
          }
        })
      },
      onProduct: (updatedProduct) => {
        queryClient.setQueryData(productKeys.detail(id), updatedProduct)
        queryClient.setQueryData<Product[]>(productKeys.lists(), (prev) =>
          prev ? prev.map((item) => (item.id === updatedProduct.id ? updatedProduct : item)) : prev
        )
        // SSE is only for status "running"; the stream closes after each
        // step, so refresh the list once the run pauses.
        const stillRunning =
          updatedProduct.stage === "build" &&
          updatedProduct.steps[updatedProduct.cur]?.status === "running"
        if (!stillRunning) {
          void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
        }
      },
      onError: () => {
        // Fallback single refetch if SSE stream drops unexpectedly
        void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
      },
    })

    return () => {
      unsubscribe()
    }
  }, [id, isRunning, stepIndex, queryClient])
}

function useProductMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<Product>
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateProductInput) => createProduct(input),
    onSuccess: (product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export function useFastEstimateQuery(hasSources: boolean, enabled: boolean) {
  return useQuery({
    queryKey: ["products", "fast-estimate", hasSources] as const,
    queryFn: () => getFastEstimate(hasSources),
    enabled,
    staleTime: 60_000,
  })
}

export function useReopenFastMutation() {
  return useProductMutation(({ id, step }: { id: string; step: FastReopenStep }) =>
    reopenFast(id, step)
  )
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all })
    },
  })
}

export function useRenameProductMutation() {
  return useProductMutation(({ id, name }: { id: string; name: string }) =>
    renameProduct(id, name)
  )
}

export function useProceedProductMutation() {
  return useProductMutation((id: string) => proceedProduct(id))
}

export function useReingestSourcesMutation() {
  return useProductMutation((id: string) => reingestProductSources(id))
}

export function useContinueQualityProductMutation() {
  return useProductMutation((id: string) => continueDespiteQuality(id))
}

export function useApproveProductMutation() {
  return useProductMutation((id: string) => approveProductStep(id))
}

const selectionSeqByKey = new Map<string, number>()

function nextSelectionSeq(key: string): number {
  const next = (selectionSeqByKey.get(key) ?? 0) + 1
  selectionSeqByKey.set(key, next)
  return next
}

function isLatestSelectionSeq(key: string, seq: number): boolean {
  return selectionSeqByKey.get(key) === seq
}

function applyStepsForSelection(product: Product, cur: number, stepStatus: StepStatus) {
  return product.steps.map((step, idx) => {
    if (idx < cur) {
      return { ...step, status: "done" as StepStatus, progress: null }
    }
    if (idx === cur) {
      return { ...step, status: stepStatus, progress: null }
    }
    return { ...step, status: "todo" as StepStatus, progress: null }
  })
}

function mergeSelectionIntoProduct(prev: Product, sel: ProductSelectionResponse): Product {
  const matchedPocket =
    sel.pocketId != null
      ? prev.pockets.find((p) => p.id === sel.pocketId) ?? prev.pocket
      : null
  return {
    ...prev,
    pocket: matchedPocket,
    type: sel.type ? sel.type.toLowerCase() : null,
    cur: sel.cur,
    steps: applyStepsForSelection(prev, sel.cur, sel.stepStatus),
  }
}

export function usePatchProductPocketMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, pocketId }: { id: string; pocketId: string }) =>
      patchProductPocket(id, pocketId),
    onMutate: async (vars) => {
      const seqKey = `pocket:${vars.id}`
      const seq = nextSelectionSeq(seqKey)
      await queryClient.cancelQueries({ queryKey: productKeys.detail(vars.id) })
      const previous = queryClient.getQueryData<Product>(productKeys.detail(vars.id))
      if (previous) {
        const nextPocket = previous.pockets.find((p) => p.id === vars.pocketId) ?? previous.pocket
        queryClient.setQueryData<Product>(productKeys.detail(vars.id), {
          ...previous,
          pocket: nextPocket,
          typePriceSuggestions: undefined,
          cur: 1,
          steps: applyStepsForSelection(previous, 1, "review"),
        })
      }
      return { previous, seq, seqKey }
    },
    onError: (error, vars, context) => {
      if (context?.previous && isLatestSelectionSeq(context.seqKey, context.seq)) {
        queryClient.setQueryData(productKeys.detail(vars.id), context.previous)
      }
      const message = error instanceof Error && error.message ? error.message : "Could not save pocket selection."
      useUiStore.getState().showToast(message)
    },
    onSuccess: (sel, vars, context) => {
      if (context && !isLatestSelectionSeq(context.seqKey, context.seq)) {
        return
      }
      queryClient.setQueryData<Product>(productKeys.detail(vars.id), (prev) =>
        prev
          ? {
              ...mergeSelectionIntoProduct(prev, sel),
              typePriceSuggestions: undefined,
            }
          : prev
      )
    },
  })
}

export function usePatchProductTypeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, typeId }: { id: string; typeId: string }) =>
      patchProductType(id, typeId),
    onMutate: async (vars) => {
      const seqKey = `type:${vars.id}`
      const seq = nextSelectionSeq(seqKey)
      await queryClient.cancelQueries({ queryKey: productKeys.detail(vars.id) })
      const previous = queryClient.getQueryData<Product>(productKeys.detail(vars.id))
      if (previous) {
        queryClient.setQueryData<Product>(productKeys.detail(vars.id), {
          ...previous,
          type: vars.typeId,
          cur: 2,
          steps: applyStepsForSelection(previous, 2, "review"),
        })
      }
      return { previous, seq, seqKey }
    },
    onError: (error, vars, context) => {
      if (context?.previous && isLatestSelectionSeq(context.seqKey, context.seq)) {
        queryClient.setQueryData(productKeys.detail(vars.id), context.previous)
      }
      const message = error instanceof Error && error.message ? error.message : "Could not save product type."
      useUiStore.getState().showToast(message)
    },
    onSuccess: (sel, vars, context) => {
      if (context && !isLatestSelectionSeq(context.seqKey, context.seq)) {
        return
      }
      queryClient.setQueryData<Product>(productKeys.detail(vars.id), (prev) =>
        prev ? mergeSelectionIntoProduct(prev, sel) : prev
      )
    },
  })
}

export function useChoosePocketMutation() {
  return usePatchProductPocketMutation()
}

export function useChooseTypeMutation() {
  return usePatchProductTypeMutation()
}

export function useAddSectionMutation() {
  return useProductMutation(({ id, title }: { id: string; title: string }) =>
    addSection(id, title)
  )
}

export function useRemoveSectionMutation() {
  return useProductMutation(({ id, sectionId }: { id: string; sectionId: string }) =>
    removeSection(id, sectionId)
  )
}

export function useRegenerateSectionMutation() {
  return useProductMutation(({ id, sectionId }: { id: string; sectionId: string }) =>
    regenerateSection(id, sectionId)
  )
}

export function useUpdateBrandMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      title,
      authorName,
      cover,
    }: {
      id: string
      title?: string
      authorName?: string
      cover?: number
    }) => updateBrand(id, { title, authorName, cover }),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: productKeys.detail(vars.id) })
      const previous = queryClient.getQueryData<Product>(productKeys.detail(vars.id))
      if (previous?.brand) {
        queryClient.setQueryData<Product>(productKeys.detail(vars.id), {
          ...previous,
          authorName: vars.authorName !== undefined ? vars.authorName : previous.authorName,
          brand: {
            ...previous.brand,
            title: vars.title ?? previous.brand.title,
            cover: vars.cover ?? previous.brand.cover,
          },
        })
      }
      return { previous }
    },
    onError: (_error, vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(productKeys.detail(vars.id), context.previous)
      }
    },
    onSuccess: (product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export function useSuggestProductMutation() {
  return useProductMutation(({ id, text }: { id: string; text: string }) =>
    suggestProductChange(id, text)
  )
}

export function useWhopDraftQuery(id: string) {
  return useQuery({
    queryKey: productKeys.whopDraft(id),
    queryFn: () => getWhopDraft(id),
    enabled: Boolean(id),
  })
}

export function useSaveWhopDraftMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & SaveWhopDraftInput) => saveWhopDraft(id, input),
    onSuccess: (draft, vars) => {
      queryClient.setQueryData(productKeys.whopDraft(vars.id), draft)
    },
  })
}

export function useListingDraftMutation() {
  return useMutation({
    mutationFn: (id: string) => generateListingDraft(id),
  })
}

export function useWhopPublishMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & PublishToWhopInput) =>
      publishToWhop(id, input),
    onSuccess: (product, vars) => {
      queryClient.setQueryData(productKeys.detail(product.id), product)
      void queryClient.invalidateQueries({ queryKey: productKeys.whopDraft(vars.id) })
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export function useSyncWhopAccessLinkMutation() {
  return useMutation({
    mutationFn: (id: string) => syncWhopAccessLink(id),
  })
}

export function useDistributeChannelOnMutation() {
  const queryClient = useQueryClient()
  return useProductMutation(
    async ({
      id,
      channel,
      titleA,
      titleB,
    }: {
      id: string
      channel: string
      titleA?: string
      titleB?: string
    }) => {
      const product = await turnOnDistributeChannel(
        id,
        channel,
        titleA && titleB ? { titleA, titleB } : undefined,
      )
      if (channel === "affiliates") {
        void queryClient.invalidateQueries({ queryKey: productKeys.affiliateCreators(id) })
        // Turning on sets the commission when there was none.
        void queryClient.invalidateQueries({ queryKey: productKeys.whopDraft(id) })
      }
      return product
    },
  )
}

export function useDistributeChannelOffMutation() {
  return useProductMutation(({ id, channel }: { id: string; channel: string }) =>
    turnOffDistributeChannel(id, channel)
  )
}

/** Read again each time the popup opens: the counts change with readers and earlier approvals. */
export function useDistributeWeekPlanQuery(id: string) {
  return useQuery({
    queryKey: productKeys.weekPlan(id),
    queryFn: () => getDistributeWeekPlan(id),
    gcTime: 0,
  })
}

export function usePostedPinsQuery(id: string, enabled: boolean) {
  return useQuery({
    queryKey: productKeys.postedPins(id),
    queryFn: () => getPostedPins(id),
    enabled: Boolean(id) && enabled,
    // The endpoint may not exist on older servers; stay quiet instead of retrying.
    retry: false,
  })
}

/** Creators of the affiliate programme, a page at a time. Asks again while RelayGuy is still looking. */
export function useAffiliateCreatorsQuery(id: string, query = "") {
  return useInfiniteQuery({
    queryKey: [...productKeys.affiliateCreators(id), query],
    queryFn: ({ pageParam }) => getAffiliateCreators(id, query, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.next,
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) => (state.data?.pages[0]?.searching ? 5000 : false),
  })
}

/** Starts a search for more creators. Stays pending until the list knows about it, so it cannot start twice. */
export function useFindMoreAffiliateCreatorsMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => findMoreAffiliateCreators(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
      return queryClient.invalidateQueries({ queryKey: productKeys.affiliateCreators(id) })
    },
  })
}

/** Publish and the Affiliates card read the commission from the same draft. */
export function useUpdateAffiliateRateMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (percent: number) => updateAffiliateRate(id, percent),
    onSuccess: ({ percent }) => {
      queryClient.setQueryData<WhopDraftResponse>(productKeys.whopDraft(id), (draft) =>
        draft ? { ...draft, affiliatePercent: percent } : draft
      )
      // The pitch on the card names the commission too.
      return queryClient.invalidateQueries({ queryKey: productKeys.detail(id) })
    },
  })
}

export function useAddAffiliateCreatorsMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (creators: CreatorEntry[]) => addAffiliateCreators(id, creators),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.affiliateCreators(id) }),
  })
}

export function useCreateAffiliateLinkMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (creatorId: number) => createAffiliateLink(id, creatorId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: productKeys.affiliateCreators(id) }),
  })
}

export function useDistributeWeekMutation() {
  const queryClient = useQueryClient()
  return useProductMutation(async ({ id, channels }: { id: string; channels: string[] }) => {
    const product = await approveDistributeWeek(id, channels)
    // Approving Affiliates starts a search; asking again makes the list follow it.
    void queryClient.invalidateQueries({ queryKey: productKeys.affiliateCreators(id) })
    return product
  })
}

export function usePromoteStartMutation() {
  return useProductMutation((id: string) => startPromote(id))
}

export function usePromoteApproveMutation() {
  return useProductMutation((id: string) => approvePromote(id))
}

export function usePromoteRedoMutation() {
  return useProductMutation((id: string) => redoPromote(id))
}

export function usePromoteRetryFailedMutation() {
  return useProductMutation((id: string) => retryFailedPromote(id))
}

export function usePromoteScheduleMutation() {
  return useProductMutation((input: string | ({ id: string } & SchedulePromoteInput)) => {
    if (typeof input === "string") {
      return schedulePromote(input)
    }
    const { id, ...options } = input
    return schedulePromote(id, Object.keys(options).length > 0 ? options : undefined)
  })
}

export function usePromoteCancelScheduleMutation() {
  return useProductMutation((id: string) => cancelPromoteSchedule(id))
}

export function usePromoteUpdateVideoMutation() {
  return useProductMutation(
    ({ id, assetId, ...input }: { id: string; assetId: string } & UpdatePromoVideoInput) =>
      updatePromoVideo(id, assetId, input)
  )
}

export function usePromoteRetryPostMutation() {
  return useProductMutation(({ id, assetId }: { id: string; assetId: string }) =>
    retryPromoPost(id, assetId)
  )
}

export function usePromotePinsQuery(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...productKeys.detail(id), "promote-pins"] as const,
    queryFn: () => getPromotePins(id),
    enabled: Boolean(id) && enabled,
  })
}

export function usePromoteGeneratePinsMutation() {
  return useProductMutation((input: string | { id: string; regenerate?: boolean }) => {
    if (typeof input === "string") {
      return generatePromotePins(input)
    }
    return generatePromotePins(input.id, input.regenerate)
  })
}

export function useCancelProductMutation() {
  return useProductMutation((id: string) => cancelProduct(id))
}

export function useResumeProductMutation() {
  return useProductMutation((id: string) => resumeProduct(id))
}

export function useAddSourcesMutation() {
  return useProductMutation(({ id, sources }: { id: string; sources: SourceItem[] }) =>
    addProductSources(id, sources)
  )
}

export function useRemoveSourceMutation() {
  return useProductMutation(({ id, sourceId }: { id: string; sourceId: string }) =>
    removeProductSource(id, sourceId)
  )
}
