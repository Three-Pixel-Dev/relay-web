import { useState } from "react"
import { Check } from "lucide-react"

import { Spin } from "@/components/common/spin"
import { ApproveWeekChannel } from "@/features/products/components/approve-week-channel"
import { ApproveWeekTotals } from "@/features/products/components/approve-week-totals"
import { protoBtn } from "@/lib/proto"
import { useDistributeWeekMutation, useDistributeWeekPlanQuery } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { ChannelCatalogItem } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

interface ApproveWeekDialogProps {
  productId: string
  channels: ChannelCatalogItem[]
}

const channelCount = (count: number) => `${count} channel${count === 1 ? "" : "s"}`

export function ApproveWeekDialog({ productId, channels }: ApproveWeekDialogProps) {
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const { data: plans, error, isFetching, refetch } = useDistributeWeekPlanQuery(productId)
  const approve = useDistributeWeekMutation()
  const [changed, setChanged] = useState<Record<string, boolean>>({})

  // In the order of the cards on the page.
  const rows = channels.flatMap((channel) => {
    const plan = plans?.find((item) => item.channel === channel.id)
    return plan ? [{ name: channel.name, plan }] : []
  })
  const open = rows.filter(({ plan }) => !plan.nextApproveAt).map(({ plan }) => plan)
  // Ticked from the start: channels with work to do. Spending money is always the user's own tick.
  const isChosen = (channel: string) => {
    const plan = open.find((item) => item.channel === channel)
    return Boolean(plan && (changed[channel] ?? (plan.newWork && plan.spendUsd === 0)))
  }
  const chosen = open.filter((plan) => isChosen(plan.channel))
  const off = channels.filter((channel) => !plans?.some((plan) => plan.channel === channel.id))

  function submit() {
    approve.mutate(
      { id: productId, channels: chosen.map((plan) => plan.channel) },
      {
        onSuccess: () => {
          closeModal()
          showToast(`${channelCount(chosen.length)} approved for this week.`)
        },
      }
    )
  }

  if (!plans) {
    return (
      <div className="mt-3">
        {error && !isFetching ? (
          <p className="text-sm text-destructive" role="alert">
            {apiError(error).message}
          </p>
        ) : (
          <div className="grid gap-2" role="status" aria-label="Loading this week's work">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-16 rounded-xl bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
            Cancel
          </button>
          {error && !isFetching ? (
            <button type="button" className={protoBtn()} onClick={() => void refetch()}>
              Try again
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <form
      className="mt-3 grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p className="text-sm text-pretty text-muted-foreground">
        {open.length
          ? "Choose the channels RelayGuy works on this week. The rest wait until you approve them."
          : "Every channel that is on is already approved for this week. There is nothing more to do now."}
      </p>
      {open.length ? <ApproveWeekTotals chosen={chosen} available={open.length} /> : null}
      <fieldset className="grid min-w-0 gap-2" disabled={approve.isPending}>
        <legend className="sr-only">Channels to approve</legend>
        {rows.map(({ name, plan }) => (
          <ApproveWeekChannel
            key={plan.channel}
            name={name}
            plan={plan}
            checked={isChosen(plan.channel)}
            onToggle={() => setChanged((prev) => ({ ...prev, [plan.channel]: !isChosen(plan.channel) }))}
          />
        ))}
      </fieldset>
      {off.length ? (
        <p className="text-xs text-pretty text-muted-foreground">
          Turned off, so not included: {off.map((channel) => channel.name).join(", ")}.
        </p>
      ) : null}
      {approve.error ? (
        <p className="text-sm text-destructive" role="alert">
          {apiError(approve.error).message}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-3 max-md:sticky max-md:bottom-0 max-md:bg-card max-md:py-3">
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          {open.length ? "Cancel" : "Close"}
        </button>
        {open.length ? (
          <button type="submit" className={protoBtn()} disabled={!chosen.length || approve.isPending}>
            {approve.isPending ? <Spin /> : <Check className="size-4" aria-hidden />}
            {chosen.length ? `Approve ${channelCount(chosen.length)}` : "Choose a channel"}
          </button>
        ) : null}
      </div>
    </form>
  )
}
