import { useEffect, useRef, useState } from "react"
import { BookOpen, ChevronLeft, Compass, Plug, Sparkles, Users } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { NavLink } from "react-router"

import { ROUTES } from "@/constants/routes"
import { cn } from "@/lib/utils"

const NAV = [
  { to: ROUTES.start, label: "Start", icon: Sparkles, end: true, newTab: false, angle: 108 },
  { to: ROUTES.products, label: "My products", icon: BookOpen, end: false, newTab: false, angle: 144 },
  { to: ROUTES.partners, label: "Partners", icon: Users, end: true, newTab: false, angle: 180 },
  { to: ROUTES.connections, label: "Connections", icon: Plug, end: true, newTab: false, angle: 216 },
  { to: ROUTES.discover, label: "Discover", icon: Compass, end: true, newTab: true, angle: 252 },
] as const

const WIDTH = 124
const HEIGHT = 220
const RADIUS = 86
const BUBBLE = 44
const CY = HEIGHT / 2

export function StartOrbitMenu() {
  const [open, setOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed top-[40%] right-0 z-20 hidden -translate-y-1/2 max-md:block"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      <AnimatePresence>
        {open
          ? NAV.map((item, index) => {
              const rad = (item.angle * Math.PI) / 180
              const x = Math.cos(rad) * RADIUS
              const y = -Math.sin(rad) * RADIUS
              const Icon = item.icon
              return (
                <motion.div
                  key={item.to}
                  className="pointer-events-auto absolute"
                  style={{ left: WIDTH - BUBBLE / 2, top: CY - BUBBLE / 2 }}
                  initial={reduceMotion ? false : { opacity: 0, x: 0, y: 0, scale: 0.4 }}
                  animate={{ opacity: 1, x, y, scale: 1 }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: 0, y: 0, scale: 0.4 }
                  }
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 24,
                    delay: reduceMotion ? 0 : index * 0.04,
                  }}
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    target={item.newTab ? "_blank" : undefined}
                    title={item.label}
                    aria-label={item.newTab ? `${item.label} (opens in a new tab)` : item.label}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "grid size-11 place-items-center rounded-full border border-border-strong bg-card text-foreground shadow-md",
                        isActive && "border-foreground bg-foreground text-background"
                      )
                    }
                  >
                    <Icon className="size-[18px]" />
                  </NavLink>
                </motion.div>
              )
            })
          : null}
      </AnimatePresence>
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close navigation" : "Open navigation"}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "pointer-events-auto absolute top-1/2 right-0 z-[1] grid h-14 w-7 -translate-y-1/2 place-items-center rounded-l-full border border-r-0 border-border-strong bg-card text-foreground shadow-md",
          open && "bg-foreground text-background"
        )}
      >
        <ChevronLeft className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
    </div>
  )
}
