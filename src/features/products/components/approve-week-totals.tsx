import type { ChannelWeekPlan } from "@/shared/types/relay"

interface ApproveWeekTotalsProps {
  chosen: ChannelWeekPlan[]
  available: number
}

/** What the ticked channels add up to; follows every tick. */
export function ApproveWeekTotals({ chosen, available }: ApproveWeekTotalsProps) {
  const sum = (key: "pins" | "emails" | "spendUsd") => chosen.reduce((total, plan) => total + plan[key], 0)
  const spend = sum("spendUsd")
  const totals = [
    { label: "Channels", value: `${chosen.length} of ${available}` },
    { label: "Pins", value: sum("pins").toLocaleString() },
    { label: "Emails", value: sum("emails").toLocaleString() },
    { label: spend ? "Ad spend, at most" : "Ad spend", value: `$${spend}` },
  ]

  return (
    <dl aria-live="polite" className="grid grid-cols-4 gap-2 max-sm:grid-cols-2">
      {totals.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse justify-end rounded-xl bg-muted p-3">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
