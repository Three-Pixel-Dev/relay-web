import type { ReactNode } from "react"
import { Link } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { ROUTES } from "@/constants/routes"
import { cn } from "@/lib/utils"

type Props = {
  className?: string
  /** When true, omit the CTA / brand row and keep only legal links. */
  compact?: boolean
}

export function SiteFooter({ className, compact = false }: Props) {
  return (
    <footer className={cn("border-t border-border", className)}>
      <div
        className={cn(
          "mx-auto flex max-w-[1120px] flex-col gap-4 px-5 py-5 text-[13px] text-muted-foreground max-[900px]:px-4",
          !compact && "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        {!compact ? (
          <Link to={ROUTES.landing} aria-label="RelayGuy" className="w-fit no-underline">
            <BrandLogo size={32} nameClassName="text-[17px]" />
          </Link>
        ) : null}

        <nav
          className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
          aria-label="Legal"
        >
          <FooterLink to={ROUTES.pricing}>Pricing</FooterLink>
          <Dot />
          <FooterLink to={ROUTES.terms}>Terms &amp; policies</FooterLink>
          <Dot />
          <FooterLink to={ROUTES.privacy}>Privacy policy</FooterLink>
          <Dot />
          <FooterLink to={ROUTES.refund}>Refund policy</FooterLink>
        </nav>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a
            href="mailto:support@relayguy.com"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            support@relayguy.com
          </a>
          {!compact ? (
            <>
              <Dot />
              <span>San San Win · Bangkok</span>
            </>
          ) : null}
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
    >
      {children}
    </Link>
  )
}

function Dot() {
  return <span className="text-border" aria-hidden>·</span>
}
