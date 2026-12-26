import type { ReactNode } from "react"

import { RelayGuyMark } from "@/components/common/relayguy-mark"

interface StorefrontNoticeProps {
  title: string
  text: string
  /** The button that gets the visitor moving again. */
  children: ReactNode
}

/** Stands where the products would be: an empty week or a failed load. */
export function StorefrontNotice({
  title,
  text,
  children,
}: StorefrontNoticeProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
      <RelayGuyMark size={84} />
      <h2 className="mt-6 text-2xl text-balance">{title}</h2>
      <p className="mt-3 mb-8 max-w-[44ch] text-base text-pretty text-muted-foreground">
        {text}
      </p>
      {children}
    </div>
  )
}
