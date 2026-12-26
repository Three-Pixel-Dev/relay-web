import type { ReactNode } from "react"
import { Link } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { ROUTES } from "@/constants/routes"

interface PublicHeaderProps {
  /** The page's own button or link, left of the theme switch. */
  children: ReactNode
}

export function PublicHeader({ children }: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-[color:var(--glass)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <Link to={ROUTES.landing} aria-label="RelayGuy" className="min-w-0">
          <BrandLogo
            size={36}
            className="gap-2 sm:gap-2.5"
            nameClassName="text-lg sm:text-xl"
          />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {children}
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
