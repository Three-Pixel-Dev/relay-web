import { Plus } from "lucide-react"

interface AddCreatorsButtonProps {
  onClick: () => void
}

/** Opens the form for the seller's own creators. The label is shorter on small screens. */
export function AddCreatorsButton({ onClick }: AddCreatorsButtonProps) {
  return (
    <button
      type="button"
      aria-label="Add my own list"
      className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md border border-border-strong px-2.5 text-[12px] font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-muted"
      onClick={onClick}
    >
      <Plus className="size-3.5" aria-hidden />
      <span className="md:hidden">Add</span>
      <span className="hidden md:inline">Add my own list</span>
    </button>
  )
}
