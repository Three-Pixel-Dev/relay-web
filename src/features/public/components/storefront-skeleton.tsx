import { Skeleton } from "@/components/ui/skeleton"

/** Same shape as the full-width product, so nothing jumps when it arrives. */
export function StorefrontSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading this week’s products"
      className="grid items-center gap-8 rounded-2xl border border-border bg-card p-6 sm:p-10 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-16 lg:p-12"
    >
      <Skeleton className="mx-auto aspect-[3/4] w-full max-w-60 rounded-sm md:max-w-none" />
      <div>
        <Skeleton className="h-9 w-full max-w-md" />
        <Skeleton className="mt-3 h-9 w-2/3 max-w-xs" />
        <Skeleton className="mt-4 h-5 w-32" />
        <Skeleton className="mt-6 h-4 w-full max-w-lg" />
        <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        <Skeleton className="mt-3 h-4 w-1/2" />
        <Skeleton className="mt-8 h-14 w-48" />
      </div>
    </div>
  )
}
