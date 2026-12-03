import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import { apiClient } from "@/app/api/client"
import { Skeleton } from "@/components/ui/skeleton"
import { ensureGoogleFontLoaded } from "@/lib/brand-palette"
import { cn } from "@/lib/utils"
import type { Palette } from "@/shared/types/relay"

interface CoverArtProps {
  palette: Palette
  variant: number
  title: string
  imageUrl?: string | null
}

function toApiRelativePath(url: string) {
  return url.startsWith("/api/") ? url.slice(4) : url
}

export function AuthGraphic({
  imageUrl,
  alt,
  className,
  fallback,
  showSkeleton = false,
}: {
  imageUrl?: string | null
  alt: string
  className?: string
  fallback?: ReactNode
  showSkeleton?: boolean
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [isLoading, setIsLoading] = useState(Boolean(imageUrl))

  useEffect(() => {
    if (!imageUrl) {
      setBlobUrl(null)
      setFailed(false)
      setIsLoading(false)
      return
    }
    let active = true
    let createdUrl: string | null = null
    setBlobUrl(null)
    setFailed(false)
    setIsLoading(true)

    apiClient
      .get<Blob>(toApiRelativePath(imageUrl), { responseType: "blob" })
      .then((res) => {
        if (!active) return
        const blob = res.data instanceof Blob ? res.data : new Blob([res.data])
        createdUrl = URL.createObjectURL(blob)
        setBlobUrl(createdUrl)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [imageUrl])

  if (isLoading && showSkeleton) {
    return <Skeleton className={cn("rounded-none", className)} />
  }
  if (blobUrl && !failed) {
    return <img src={blobUrl} alt={alt} className={className} />
  }
  return <>{fallback ?? null}</>
}

export function CoverArt({ palette, variant, title, imageUrl }: CoverArtProps) {
  const svgFallback = <CoverArtSvg palette={palette} variant={variant} title={title} />

  if (imageUrl) {
    return (
      <AuthGraphic
        imageUrl={imageUrl}
        alt={title}
        className="block aspect-3/4 w-full object-cover"
        fallback={svgFallback}
        showSkeleton
      />
    )
  }

  return svgFallback
}

function templateCoverLayout(palette: Palette, variant: number, title: string) {
  const [page, ink, acc, tint] = palette.cols
  const words = title.split(" ")
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    if (`${current} ${word}`.trim().length > 16) {
      lines.push(current.trim())
      current = word
    } else {
      current += ` ${word}`
    }
  }
  if (current.trim()) lines.push(current.trim())
  const bg = variant === 1 ? ink : page
  const textFill = variant === 1 ? page : ink
  const anchor: "middle" | "start" = variant === 2 ? "middle" : "start"
  const x = variant === 2 ? 150 : 24
  return { page, ink, acc, tint, lines, bg, textFill, anchor, x }
}

/**
 * Renders the template cover (the same art as the SVG preview) to a PNG so it can be
 * uploaded to Whop when no generated cover image exists. Returns base64 without a data: prefix.
 */
export async function renderTemplateCoverPng(
  palette: Palette,
  variant: number,
  title: string,
  scale = 3
): Promise<string> {
  const { ink, acc, tint, lines, bg, textFill, anchor, x } = templateCoverLayout(
    palette,
    variant,
    title
  )
  const displayFont = `"${palette.display}", Georgia, serif`
  ensureGoogleFontLoaded(palette.display)
  try {
    await document.fonts.load(`700 20px "${palette.display}"`)
  } catch {
    // Fall back to Georgia/serif if the web font can't load.
  }

  const canvas = document.createElement("canvas")
  canvas.width = 300 * scale
  canvas.height = 400 * scale
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is not supported in this browser.")
  ctx.scale(scale, scale)

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 300, 400)
  if (variant === 0) {
    ctx.fillStyle = acc
    ctx.fillRect(0, 260, 300, 140)
    ctx.fillStyle = tint
    ctx.beginPath()
    ctx.arc(230, 300, 46, 0, Math.PI * 2)
    ctx.fill()
  } else if (variant === 1) {
    ctx.globalAlpha = 0.9
    ctx.fillStyle = acc
    ctx.beginPath()
    ctx.arc(150, 290, 90, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = tint
    ctx.fillRect(24, 360, 120, 6)
  } else {
    ctx.fillStyle = tint
    ctx.beginPath()
    ctx.roundRect(24, 200, 252, 160, 12)
    ctx.fill()
    ctx.strokeStyle = acc
    ctx.lineWidth = 6
    ctx.stroke(new Path2D("M60 330c40-60 80-60 120-10s60 30 76 10"))
  }

  ctx.textAlign = anchor === "middle" ? "center" : "left"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = textFill
  ctx.font = `700 20px ${displayFont}`
  lines.slice(0, 4).forEach((line, index) => ctx.fillText(line, x, 70 + index * 26))

  ctx.globalAlpha = 0.8
  ctx.fillStyle = variant === 1 ? tint : ink
  ctx.font = "10px sans-serif"
  ctx.fillText("A RELAYGUY-BUILT GUIDE", x, 380)
  ctx.globalAlpha = 1

  const dataUrl = canvas.toDataURL("image/png")
  return dataUrl.slice(dataUrl.indexOf(",") + 1)
}

function CoverArtSvg({
  palette,
  variant,
  title,
}: {
  palette: Palette
  variant: number
  title: string
}) {
  useEffect(() => {
    ensureGoogleFontLoaded(palette.display)
  }, [palette.display])

  const { ink, acc, tint, lines, bg, textFill, anchor, x } = templateCoverLayout(
    palette,
    variant,
    title
  )

  return (
    <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" className="block size-full">
      <rect width="300" height="400" fill={bg} />
      {variant === 0 ? (
        <>
          <rect x="0" y="260" width="300" height="140" fill={acc} />
          <circle cx="230" cy="300" r="46" fill={tint} />
        </>
      ) : variant === 1 ? (
        <>
          <circle cx="150" cy="290" r="90" fill={acc} opacity=".9" />
          <rect x="24" y="360" width="120" height="6" fill={tint} />
        </>
      ) : (
        <>
          <rect x="24" y="200" width="252" height="160" rx="12" fill={tint} />
          <path
            d="M60 330c40-60 80-60 120-10s60 30 76 10"
            stroke={acc}
            strokeWidth="6"
            fill="none"
          />
        </>
      )}
      {lines.slice(0, 4).map((line, index) => (
        <text
          key={`${line}-${index}`}
          x={x}
          y={70 + index * 26}
          fontFamily={`${palette.display}, Georgia, serif`}
          fontWeight="700"
          fontSize="20"
          fill={textFill}
          textAnchor={anchor}
        >
          {line}
        </text>
      ))}
      <text
        x={x}
        y="380"
        fontFamily="sans-serif"
        fontSize="10"
        fill={variant === 1 ? tint : ink}
        textAnchor={anchor}
        opacity=".8"
      >
        A RELAYGUY-BUILT GUIDE
      </text>
    </svg>
  )
}

export function PosterLite() {
  return (
    <svg
      viewBox="0 0 90 120"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className="block size-full"
    >
      {/* Same fills as prototype posterLite — stays light in both themes */}
      <rect width="90" height="120" fill="#ececec" />
      <rect x="14" y="18" width="62" height="6" rx="3" fill="#111111" />
      <rect x="14" y="32" width="48" height="4" rx="2" fill="#b5b5b5" />
      <rect x="14" y="42" width="56" height="4" rx="2" fill="#b5b5b5" />
    </svg>
  )
}
