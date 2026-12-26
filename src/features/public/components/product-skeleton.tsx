import { Skeleton } from "@/components/ui/skeleton"

/** Same shape as the top of the product page. */
export function ProductSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading this product"
      className="mx-auto grid max-w-[1120px] items-center gap-8 px-4 py-8 sm:px-5 sm:py-16 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-12 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-20"
    >
      <Skeleton className="mx-auto aspect-[3/4] w-full max-w-52 rounded-sm md:max-w-none" />
      <div>
        <Skeleton className="h-10 w-full max-w-lg" />
        <Skeleton className="mt-3 h-10 w-2/3 max-w-sm" />
        <Skeleton className="mt-4 h-5 w-32" />
        <Skeleton className="mt-6 h-4 w-full max-w-lg" />
        <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        <Skeleton className="mt-3 h-4 w-1/2" />
        <Skeleton className="mt-8 h-14 w-48" />
      </div>
    </div>
  )
}
