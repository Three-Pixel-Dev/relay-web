import { ExternalLink } from "lucide-react"

import { protoBtn } from "@/lib/proto"
import { usePostedPinsQuery } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { PostedPin } from "@/shared/types/relay"

const PREVIEW_COUNT = 5
const PIN_URL_PREFIX = "https://www.pinterest.com/"

function formatPostedAt(postedAt: string | null): string | null {
  if (!postedAt) return null
  const date = new Date(postedAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

function PostedPinRow({ pin }: { pin: PostedPin }) {
  const postedAt = formatPostedAt(pin.postedAt)
  return (
    <li className="flex min-w-0 items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium leading-snug text-foreground">{pin.title}</p>
        {postedAt ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{postedAt}</p> : null}
      </div>
      <a
        href={pin.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`${pin.title} — View on Pinterest (opens in a new tab)`}
        className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-primary underline-offset-2 hover:underline"
      >
        View on Pinterest
        <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </li>
  )
}

export function PostedPins({ productId, channelOn }: { productId: string; channelOn: boolean }) {
  const openModal = useUiStore((state) => state.openModal)
  const { data: pins, isPending, isError } = usePostedPinsQuery(productId, true)

  // Loading and error (e.g. an older server without the endpoint) stay quiet.
  if (isPending || isError || !pins) return null

  const valid = pins.filter((pin) => pin.url.startsWith(PIN_URL_PREFIX))
  if (!valid.length && !channelOn) return null

  const preview = valid.slice(0, PREVIEW_COUNT)

  function openAll() {
    openModal({
      title: "Posted pins",
      body: (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <ul className="space-y-3">
            {valid.map((pin) => (
              <PostedPinRow key={pin.id} pin={pin} />
            ))}
          </ul>
        </div>
      ),
    })
  }

  return (
    <div className="mt-2 rounded-lg border border-border/70 bg-background px-2.5 py-2">
      <div className="mb-1 font-medium text-foreground">Posted pins</div>
      {valid.length ? (
        <>
          <ul className="space-y-3">
            {preview.map((pin) => (
              <PostedPinRow key={pin.id} pin={pin} />
            ))}
          </ul>
          {valid.length > PREVIEW_COUNT ? (
            <button type="button" className={protoBtn({ variant: "ghost" })} onClick={openAll}>
              View all {valid.length}
            </button>
          ) : null}
        </>
      ) : (
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Links to your pins appear here after they are posted.
        </p>
      )}
    </div>
  )
}
