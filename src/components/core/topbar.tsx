import { Link, useLocation, useNavigate } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { UserAvatar } from "@/components/common/user-avatar"
import { ROUTES } from "@/constants/routes"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useLogoutMutation } from "@/shared/queries/auth.query"
import { useProductQuery } from "@/shared/queries/product.query"
import { useWorkspaceQuery } from "@/shared/queries/workspace.query"
import { useSessionStore } from "@/shared/stores/session.store"
import { productName } from "@/util/format"

export function Topbar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const id = pathname.match(/^\/products\/([^/]+)/)?.[1]
  const { data: workspace } = useWorkspaceQuery()
  const { data: product } = useProductQuery(id)
  const user = useSessionStore((s) => s.user)
  const logout = useLogoutMutation()
  const connected = Object.values(workspace?.services ?? {}).filter(
    (service) => service.status === "connected"
  ).length

  const productTitle = productName(product)
  const stageCrumbs: Record<string, string> = {
    build: "Build",
    publish: "Publish",
    distribute: "Distribute",
    promote: "Promote",
  }
  const stage = pathname.split("/")[3]
  const crumbs = (() => {
    if (pathname.startsWith("/products/") && id) {
      return (
        <>
          <Link to={ROUTES.products}>My products</Link>
          {" / "}
          <Link to={ROUTES.product(id)}>
            <b className="text-foreground">{productTitle}</b>
          </Link>
          {stage && stageCrumbs[stage] ? (
            <>
              {" / "}
              <b className="text-foreground">{stageCrumbs[stage]}</b>
            </>
          ) : null}
        </>
      )
    }
    if (pathname === ROUTES.products) return <b className="text-foreground">My products</b>
    if (pathname === ROUTES.partners) return <b className="text-foreground">Partners</b>
    if (pathname === ROUTES.connections) return <b className="text-foreground">Connections</b>
    if (pathname === ROUTES.profile) return <b className="text-foreground">Profile</b>
    if (pathname === ROUTES.admin) return <b className="text-foreground">Admin</b>
    return <b className="text-foreground">Start</b>
  })()

  const planLabel = workspace?.sub === "yearly" ? "Yearly" : "6 months"
  const planChipFull = workspace?.sub
    ? `RelayGuy ${planLabel} · ${connected} connected`
    : "Choose a plan"
  const planChipShort = workspace?.sub
    ? planLabel === "Yearly"
      ? "Yearly"
      : "6 mo"
    : "Plan"

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-[color:var(--glass)] px-8 py-4 backdrop-blur-md max-md:gap-1.5 max-md:px-3 max-md:py-2.5">
      <Link
        to={ROUTES.start}
        className="hidden min-w-0 items-center max-md:flex"
        aria-label="RelayGuy"
      >
        <BrandLogo
          size={34}
          className="gap-1.5 [--rg-mark:28px]"
          nameClassName="truncate text-[15px] max-[380px]:hidden"
        />
      </Link>
      <div className="min-w-0 text-sm font-medium text-muted-foreground max-md:hidden">{crumbs}</div>
      <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
        <ThemeToggle className="size-8 max-md:size-8 sm:size-9" />
        <Link
          to={ROUTES.connections}
          title={planChipFull}
          className="flex min-w-0 items-center gap-1.5 rounded-full border border-border bg-card py-1.5 pr-2.5 pl-2 text-[12px] font-semibold sm:gap-2 sm:py-2 sm:pr-3 sm:pl-2.5 sm:text-[13px]"
        >
          <i
            className={cn(
              "size-2 shrink-0 rounded-full not-italic",
              workspace?.sub ? "bg-success" : "bg-destructive"
            )}
          />
          <span className="md:hidden">{planChipShort}</span>
          <span className="hidden md:inline">{planChipFull}</span>
        </Link>
        <Link to={ROUTES.profile} title={user?.email} aria-label="Profile" className="shrink-0">
          <UserAvatar
            name={user?.name}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
            size={32}
          />
        </Link>
        <button
          type="button"
          className={cn(protoBtn({ variant: "ghost" }), "max-md:hidden")}
          disabled={logout.isPending}
          onClick={() =>
            logout.mutate(undefined, {
              onSuccess: () => void navigate(ROUTES.login),
            })
          }
        >
          Sign out
        </button>
      </div>
    </header>
  )
}
