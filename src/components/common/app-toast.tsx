import { RelayGuyMark } from "@/components/common/relayguy-mark"
import { ROUTES } from "@/constants/routes"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/shared/stores/ui.store"

export function AppToast() {
  const toast = useUiStore((state) => state.toast)
  const hasConnectionsHint = Boolean(toast && /connections/i.test(toast))

  return (
    <div
      className={cn(
        "fixed bottom-[26px] left-1/2 z-60 flex w-auto max-w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 translate-y-5 items-center gap-2.5 rounded-xl bg-foreground px-[18px] py-3 text-left text-sm font-semibold text-background opacity-0 transition duration-200 max-md:top-[calc(64px+env(safe-area-inset-top))] max-md:bottom-auto max-md:left-4 max-md:right-4 max-md:translate-x-0 max-md:translate-y-[-1.25rem] max-md:w-auto max-md:max-w-none",
        hasConnectionsHint ? "pointer-events-auto" : "pointer-events-none",
        toast && "translate-y-0 opacity-100 max-md:translate-y-0"
      )}
      role="status"
      aria-live="polite"
    >
      <RelayGuyMark size={26} className="border-0" />
      <span>{toast}</span>
      {hasConnectionsHint ? (
        // Plain <a> so toast never depends on Router context (safe if remounted outside).
        <a href={ROUTES.connections} className="ml-1 underline underline-offset-2">
          Open Connections
        </a>
      ) : null}
    </div>
  )
}
