export function ProductPageSkeleton() {
  return (
    <div className="grid gap-4 py-2" role="status" aria-label="Loading product">
      <div className="h-9 w-72 animate-pulse rounded-md bg-muted" />
      <div className="grid gap-2">
        <div className="h-4 w-40 animate-pulse rounded bg-muted" />
        <div className="h-8 w-56 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-44 w-full animate-pulse rounded-xl border border-border bg-muted/60" />
      <div className="grid grid-cols-2 gap-3.5 max-md:grid-cols-1">
        <div className="h-32 animate-pulse rounded-xl border border-border bg-muted/60" />
        <div className="h-32 animate-pulse rounded-xl border border-border bg-muted/60" />
      </div>
    </div>
  )
}
