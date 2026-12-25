import { useEffect, useRef, useState } from "react"

import { AuthGraphic } from "@/components/common/cover-art"
import { Button } from "@/components/ui/button"
import { useProductQuery, usePromotePinsQuery } from "@/shared/queries/product.query"
import type { PromoPin } from "@/shared/types/relay"

function LazyPinTile({ pin, onOpen }: { pin: PromoPin; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined")

  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "200px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      aria-label={`View ${pin.title} large`}
      className="group flex flex-col gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <span className="block aspect-[2/3] overflow-hidden rounded-lg border border-border bg-muted">
        {visible ? (
          <AuthGraphic
            imageUrl={pin.url}
            alt={pin.title}
            className="block size-full object-cover transition-transform group-hover:scale-[1.02]"
          />
        ) : null}
      </span>
      <span className="line-clamp-2 text-sm font-medium">{pin.title}</span>
    </button>
  )
}

export function PinGallery({
  productId,
  initialPins,
  initialIndex,
}: {
  productId: string
  initialPins: PromoPin[]
  initialIndex?: number | null
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialIndex != null && initialPins[initialIndex] ? initialPins[initialIndex].id : null
  )
  const { data, isPending, isError, refetch } = usePromotePinsQuery(productId, true)
  const { data: product } = useProductQuery(productId)
  const pins = data ?? initialPins
  const pinsStatus = product?.promote?.pins?.status
  const previousStatusRef = useRef<string | undefined>(pinsStatus)

  useEffect(() => {
    if (previousStatusRef.current === "running" && pinsStatus !== "running") {
      void refetch()
    }
    previousStatusRef.current = pinsStatus
  }, [pinsStatus, refetch])

  const selectedIndex = selectedId ? pins.findIndex((pin) => pin.id === selectedId) : -1

  useEffect(() => {
    if (selectedIndex === -1) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        setSelectedId(pins[(selectedIndex - 1 + pins.length) % pins.length].id)
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        setSelectedId(pins[(selectedIndex + 1) % pins.length].id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selectedIndex, pins])

  if (selectedIndex !== -1) {
    const pin = pins[selectedIndex]
    const isFullListLoaded = Boolean(data)
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
            Back to all
          </Button>
          <p className="text-sm font-semibold text-muted-foreground">
            {isFullListLoaded ? `Pin ${selectedIndex + 1} of ${pins.length}` : `Pin ${selectedIndex + 1}`}
          </p>
        </div>
        <div className="flex items-start justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous pin"
            onClick={() => setSelectedId(pins[(selectedIndex - 1 + pins.length) % pins.length].id)}
          >
            <span aria-hidden="true">←</span>
          </Button>
          <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
            <div className="flex max-h-[70vh] w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
              <AuthGraphic
                imageUrl={pin.url}
                alt={pin.title}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
            <div className="w-full text-center">
              <h3 className="font-semibold">{pin.title}</h3>
              {pin.caption ? <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{pin.caption}</p> : null}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next pin"
            onClick={() => setSelectedId(pins[(selectedIndex + 1) % pins.length].id)}
          >
            <span aria-hidden="true">→</span>
          </Button>
        </div>
      </div>
    )
  }

  if (isPending && pins.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Loading pin graphics…</p>
  }

  if (isError && pins.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load the pin graphics.</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  if (pins.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No pin graphics yet.</p>
  }

  const showingSamples = !data

  return (
    <div className="flex flex-col gap-3">
      {showingSamples && isPending ? (
        <p className="text-sm text-muted-foreground">Loading all pin graphics…</p>
      ) : null}
      {showingSamples && isError ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load all the pin graphics. Showing the first {pins.length}.
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {pins.map((pin) => (
          <LazyPinTile key={pin.id} pin={pin} onOpen={() => setSelectedId(pin.id)} />
        ))}
      </div>
    </div>
  )
}
