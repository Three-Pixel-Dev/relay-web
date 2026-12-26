import { cn } from "@/lib/utils"
import type { ChannelWeekPlan } from "@/shared/types/relay"

interface ApproveWeekChannelProps {
  name: string
  plan: ChannelWeekPlan
  checked: boolean
  onToggle: () => void
}

/** One channel in the approve popup: tick box, what it does this week and the short count. */
export function ApproveWeekChannel({ name, plan, checked, onToggle }: ApproveWeekChannelProps) {
  const opensAt = plan.nextApproveAt ? new Date(plan.nextApproveAt) : null

  return (
    <label
      className={cn(
        "flex min-h-11 items-start gap-3 rounded-xl border-[1.5px] border-border bg-muted/40 p-3 transition-colors",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
        opensAt ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted",
        checked && "border-primary bg-primary/5 hover:bg-primary/5"
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 accent-primary outline-none"
        checked={checked}
        disabled={Boolean(opensAt)}
        onChange={onToggle}
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className={cn("text-sm font-semibold", opensAt && "text-muted-foreground")}>{name}</span>
          <span
            className={cn("text-sm font-semibold", (opensAt || !plan.newWork) && "font-normal text-muted-foreground")}
          >
            {opensAt ? "Approved" : plan.amount}
          </span>
        </span>
        <span className="mt-0.5 block text-xs leading-5 text-pretty text-muted-foreground">
          {opensAt
            ? `Opens again on ${opensAt.toLocaleDateString(undefined, { day: "numeric", month: "short" })}.`
            : plan.detail}
        </span>
      </span>
    </label>
  )
}
