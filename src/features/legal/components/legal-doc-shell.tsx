import type { ReactNode } from "react"
import { Link } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { SiteFooter } from "@/components/common/site-footer"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { ROUTES } from "@/constants/routes"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"

type Props = {
  title: string
  lastUpdated: string
  intro?: ReactNode
  children: ReactNode
}

export function LegalDocShell({ title, lastUpdated, intro, children }: Props) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-[color:var(--glass)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-5 py-3 max-[900px]:px-4">
          <Link to={ROUTES.landing} aria-label="RelayGuy">
            <BrandLogo size={42} />
          </Link>
          <nav className="flex gap-1 max-[900px]:hidden" aria-label="Legal">
            <HeaderNavLink to={ROUTES.pricing}>Pricing</HeaderNavLink>
            <HeaderNavLink to={ROUTES.terms}>Terms</HeaderNavLink>
            <HeaderNavLink to={ROUTES.privacy}>Privacy</HeaderNavLink>
            <HeaderNavLink to={ROUTES.refund}>Refund</HeaderNavLink>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to={ROUTES.login}
              className={cn(protoBtn({ variant: "ghost" }), "max-[900px]:hidden")}
            >
              Sign in
            </Link>
            <Link to={ROUTES.login} className={protoBtn()}>
              Start building
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-12 max-[900px]:px-4 max-[900px]:py-8">
        <p className="mb-2 text-[13px] text-muted-foreground">Last updated {lastUpdated}</p>
        <h1 className="mb-3 text-[34px] leading-tight font-extrabold tracking-[-0.03em] max-[900px]:text-[28px]">
          {title}
        </h1>
        {intro ? (
          <div className="mb-10 max-w-[70ch] text-[17px] leading-relaxed text-muted-foreground">
            {intro}
          </div>
        ) : null}
        {children}
      </main>

      <SiteFooter />
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8 max-w-[70ch] last:mb-0">
      <h2 className="mb-2.5 text-[18px] font-bold tracking-tight text-foreground">{title}</h2>
      <div className="space-y-2.5 text-[15px] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

function HeaderNavLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {children}
    </Link>
  )
}
