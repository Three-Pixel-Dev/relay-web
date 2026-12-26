import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { RefObject } from "react"

import { easeOutSoft } from "@/shared/motion-variants"

interface TaglineRevealProps {
  /** Each sentence starts on its own line. */
  lines: string[]
  root: RefObject<Element | null>
}

const sentence: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}

const word: Variants = {
  hidden: { opacity: 0.25 },
  show: { opacity: 1, transition: { duration: 0.6, ease: easeOutSoft } },
}

/** A large line that lights up word by word the first time it is scrolled to. */
export function TaglineReveal({ lines, root }: TaglineRevealProps) {
  const reduceMotion = useReducedMotion()
  const className =
    "max-w-[900px] space-y-4 font-heading text-3xl tracking-[-0.02em] text-balance sm:text-4xl lg:text-5xl lg:leading-[1.1]"

  if (reduceMotion) {
    return (
      <div className={className}>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    )
  }

  return (
    <motion.div
      className={className}
      variants={sentence}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6, root }}
    >
      {lines.map((line) => (
        <p key={line}>
          {line.split(" ").map((part, index) => (
            <motion.span key={index} variants={word}>
              {part}{" "}
            </motion.span>
          ))}
        </p>
      ))}
    </motion.div>
  )
}
