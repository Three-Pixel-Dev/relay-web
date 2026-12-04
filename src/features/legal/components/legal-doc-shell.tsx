import type { ReactNode } from "react"
import { Link } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { SiteFooter } from "@/components/common/site-footer"
import { ROUTES } from "@/constants/routes"
import { cardClass } from "@/lib/proto"
import { cn } from "@/lib/utils"

type Props = {
  title: string
  lastUpdated: string
  intro?: ReactNode
  children: ReactNode
}

export function LegalDocShell({ title, lastUpdated, intro, children }: Props) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[radial-gradient(1200px_600px_at_10%_-10%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent)] bg-background">
      <div className="mx-auto w-full max-w-[640px] flex-1 px-6 py-10">
        <div className="mb-6 text-center">
          <Link to={ROUTES.landing} className="inline-flex no-underline" aria-label="RelayGuy">
            <BrandLogo size={48} nameClassName="text-[28px]" />
          </Link>
          <p className="mt-1.5 text-[13px] text-muted-foreground">Build, sell, get seen</p>
        </div>

        <article className={cn(cardClass, "p-[22px] sm:p-8")}>
          <p className="mb-2 text-[13px] text-muted-foreground">Last updated {lastUpdated}</p>
          <h1 className="mb-3 text-2xl font-bold tracking-tight">{title}</h1>
          {intro ? (
            <div className="mb-6 text-[14px] leading-relaxed text-muted-foreground">{intro}</div>
          ) : null}
          {children}
        </article>
      </div>
      <SiteFooter compact />
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <h2 className="mb-2 text-[15px] font-bold tracking-tight text-foreground">{title}</h2>
      <div className="space-y-2.5 text-[14px] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}
