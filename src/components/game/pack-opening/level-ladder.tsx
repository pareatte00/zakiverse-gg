"use client"

import { LevelGem, MAX_CARD_LEVEL } from "@/components/game/card-level"
import { motion } from "framer-motion"
import { useEffect, useState } from "react"

const STEP = 38
/** How much further the gems keep from the big one. */
const ROOM = 12
const LEVELS = Array.from({ length: MAX_CARD_LEVEL }, (_, i) => i + 1)
const GLIDE = { duration: 0.75, ease: [ 0.45, 0, 0.15, 1 ] } as const
const GEM = "absolute -top-4 left-0 isolate block h-8 w-8"

interface LevelLadderProps {
  /** Nothing for a card that was not owned before. */
  from:    number
  /** Nothing for a card that is not owned. */
  to:      number
  /** Seconds until the gem on the card changes. */
  delay:   number
  isFast?: boolean
  /** From one gem to the next, in pixels. */
  step?:   number
}

/** All the gems beside a big card. The big one shows its level, and climbs a place while it turns into the next. */
export function LevelLadder({ from, to, delay, isFast, step = STEP }: LevelLadderProps) {
  const placeOf = (at: number) => ((MAX_CARD_LEVEL + 1) / 2 - at) * step
  const [ level, setLevel ] = useState(from)
  const glide = isFast ? { ...GLIDE, duration: 0.45 } : GLIDE

  useEffect(() => {
    const timer = setTimeout(() => setLevel(to), delay * 1000)

    return () => clearTimeout(timer)
  }, [ to, delay ])

  return (
    <motion.div
      aria-hidden
      animate={{ opacity: 1, x: 0 }}
      className={"card-level pointer-events-none absolute left-[calc(100%+18px)] top-1/2 h-0 w-8"}
      initial={{ opacity: 0, x: 12 }}
      transition={{ duration: isFast ? 0.15 : 0.35, ease: "easeOut" }}
    >
      {LEVELS.map((at) => {
        const away = Math.sign(at - level)

        return (
          <motion.span
            animate={{ y: placeOf(at) - away * ROOM, scale: away ? 0.75 : 0.4, opacity: away > 0 ? 0.3 : away ? 0.75 : 0 }}
            className={GEM}
            initial={false}
            key={at}
            transition={glide}
          >
            <LevelGem isMoving={at <= to} level={at} />
          </motion.span>
        )
      })}

      <motion.span
        animate={{ y: placeOf(Math.max(level, 1)), scale: level ? 1.6 : 0.6, opacity: level ? 1 : 0 }}
        className={GEM}
        initial={false}
        transition={glide}
      >
        {from > 0 && from !== to && (
          <span className={"absolute inset-0 isolate"}>
            <LevelGem isMoving level={from} />
          </span>
        )}

        <motion.span animate={{ opacity: level === to ? 1 : 0 }} className={"absolute inset-0 isolate"} initial={false} transition={{ duration: isFast ? 0.25 : 0.4, delay: from ? isFast ? 0.1 : 0.18 : 0 }}>
          {to > 0 && <LevelGem isMoving level={to} />}
        </motion.span>
      </motion.span>
    </motion.div>
  )
}
