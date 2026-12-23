import { motion, useReducedMotion } from "framer-motion"

import { floatTransition } from "@/shared/motion-variants"
import { cn } from "@/lib/utils"

const STICKS: {
  className: string
  label: string
  title: string
  detail: string
  floatY: [number, number]
  duration: number
  delay: number
}[] = [
  {
    className: "top-[6%] left-[3%] sm:-left-[5%] sm:top-[8%]",
    label: "Step 5 of 7",
    title: "Manuscript",
    detail: "11 sections · 11,868 words",
    floatY: [-6, 5],
    duration: 3.6,
    delay: 0.1,
  },
  {
    className: "top-[42%] right-[3%] sm:-right-[6%] sm:top-[46%]",
    label: "Live on Whop",
    title: "$17 checkout",
    detail: "Files sent after payment",
    floatY: [5, -7],
    duration: 4.2,
    delay: 0.55,
  },
  {
    className: "bottom-[4%] left-[3%] right-[8%] sm:right-auto sm:left-[4%] sm:bottom-[6%]",
    label: "AI spend so far",
    title: "$0.27 in AI (text build)",
    detail: "YouTube/audio costs more",
    floatY: [-4, 6],
    duration: 3.9,
    delay: 0.95,
  },
]

export function LandingHeroArt() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(100%,440px)] min-[901px]:max-w-[440px]">
      {/* Mascot frame — sticks stay outside so hover scale can't composite against white */}
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-[22px] border border-border bg-white"
        aria-hidden
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        whileHover={reduceMotion ? undefined : { scale: 1.015 }}
      >
        <motion.img
          src="/brand/relayguy-mark-square-1024.png"
          alt=""
          className="absolute inset-[8%] size-auto object-contain mix-blend-multiply"
          animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
          transition={floatTransition(5.2)}
        />
      </motion.div>

      {STICKS.map((stick) => (
        <StatusStick
          key={stick.title}
          className={stick.className}
          label={stick.label}
          title={stick.title}
          detail={stick.detail}
          floatY={stick.floatY}
          duration={stick.duration}
          delay={stick.delay}
          reduceMotion={Boolean(reduceMotion)}
        />
      ))}
    </div>
  )
}

interface StatusStickProps {
  className?: string
  label: string
  title: string
  detail: string
  floatY: [number, number]
  duration: number
  delay: number
  reduceMotion: boolean
}

function StatusStick({
  className,
  label,
  title,
  detail,
  floatY,
  duration,
  delay,
  reduceMotion,
}: StatusStickProps) {
  return (
    <motion.div
      className={cn("absolute z-10", className)}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={
        reduceMotion
          ? { opacity: 1, y: 0 }
          : {
              opacity: 1,
              y: floatY,
            }
      }
      transition={
        reduceMotion
          ? { duration: 0.2 }
          : {
              opacity: { duration: 0.4, delay: delay * 0.35 },
              y: floatTransition(duration, delay),
            }
      }
    >
      <motion.div
        className="grid w-full max-w-[min(100%,240px)] cursor-default gap-px rounded-xl border border-border bg-background px-2.5 py-2 shadow-[0_8px_24px_color-mix(in_oklab,var(--primary)_8%,transparent)] dark:shadow-[0_8px_24px_rgb(0_0_0_/0.55)] sm:max-w-none sm:px-3.5 sm:py-2.5"
        style={{ transformOrigin: "center center" }}
        whileHover={
          reduceMotion
            ? undefined
            : {
                scale: 1.05,
                rotate: -1.5,
                transition: { type: "spring", stiffness: 400, damping: 20 },
              }
        }
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      >
        <small className="text-[10.5px] font-semibold text-muted-foreground sm:text-[11.5px]">
          {label}
        </small>
        <b className="text-[14px] font-extrabold tracking-[-0.02em] text-pretty sm:text-[17px]">
          {title}
        </b>
        {detail ? (
          <span className="text-[11px] text-muted-foreground sm:text-xs">{detail}</span>
        ) : null}
      </motion.div>
    </motion.div>
  )
}
