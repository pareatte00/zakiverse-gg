"use client"

import { inHand, Secret, SPRING } from "@/components/game/inbox/drops"
import { colorOf, SeriesTile } from "@/components/game/series-tile"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

const SECRETS = 3
const WIDTH = 132
const LAND_S = 0.75
const POP = { type: "spring", stiffness: 260, damping: 15, delay: LAND_S - 0.3 } as const

/** A whole new series: its letter lands in front of packs that are still a secret. */
export function SeriesDrop({ series }: { series: string }) {
  return (
    <>
      <div aria-hidden className={"absolute inset-0 -z-10 overflow-clip"}>
        <motion.span
          animate={{ opacity: 0.45, scale: 1 }}
          className={cn("absolute left-1/2 top-[47%] -ml-52 -mt-52 h-104 w-104 rounded-full bg-gradient-to-b blur-3xl", colorOf(series))}
          initial={{ opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.9, delay: LAND_S - 0.15, ease: "easeOut" }}
        />

        <motion.span animate={{ opacity: 0.16 }} className={"absolute left-1/2 top-[47%] block"} initial={{ opacity: 0 }} transition={{ duration: 0.8, delay: LAND_S }}>
          <motion.span
            animate={{ rotate: 360 }}
            className={"absolute -left-[70dvh] -top-[70dvh] block h-[140dvh] w-[140dvh]"}
            style={{ background: "repeating-conic-gradient(#fff 0deg 9deg, transparent 9deg 30deg)", maskImage: "radial-gradient(circle, #000 12%, transparent 52%)" }}
            transition={{ duration: 60, ease: "linear", repeat: Infinity }}
          />
        </motion.span>
      </div>

      <div className={"absolute inset-x-0 top-[calc(7dvh+var(--safe-top))] text-center"}>
        <motion.p animate={{ opacity: 1, y: 0 }} className={"text-[1.0625rem]/5.5 font-semibold text-amber-300"} initial={{ opacity: 0, y: -16 }} transition={{ ...SPRING, delay: LAND_S + 0.1 }}>
          New series
        </motion.p>

        <motion.h2 animate={{ opacity: 1, y: 0 }} className={"mt-1 text-[2rem]/9 font-bold text-stone-50"} initial={{ opacity: 0, y: -16 }} transition={{ ...SPRING, delay: LAND_S + 0.2 }}>
          {`Series ${series} is here`}
        </motion.h2>
      </div>

      <div aria-hidden className={"absolute left-1/2 top-[47%]"}>
        {Array.from({ length: SECRETS }, (_, i) => {
          const { x, y, rotate, zIndex } = inHand(i, SECRETS)

          return (
            <motion.div
              animate={{ x: x * WIDTH, y: y * WIDTH, rotate, opacity: 1 }}
              className={"absolute"}
              initial={{ x: 0, y: 420, rotate: 0, opacity: 0 }}
              key={i}
              style={{ width: WIDTH, left: -WIDTH / 2, top: -WIDTH * 0.96, zIndex }}
              transition={{ ...SPRING, delay: 0.1 + Math.abs(x) * 0.12 }}
            >
              <Secret isBlank />
            </motion.div>
          )
        })}

        <motion.span
          animate={{ scale: 3.4, opacity: [ 0, 0.9, 0 ] }}
          className={"absolute -left-16 -top-16 z-10 h-32 w-32 rounded-[2.25rem] border-4 border-white"}
          initial={{ scale: 0.8, opacity: 0 }}
          transition={{ duration: 0.8, delay: LAND_S, ease: "easeOut", opacity: { duration: 0.8, delay: LAND_S, times: [ 0, 0.05, 1 ] }}}
        />

        <motion.div
          animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
          className={"absolute -left-16 -top-16 z-20 drop-shadow-[0_18px_24px_rgb(0_0_0/0.55)]"}
          initial={{ y: -320, scale: 1.7, rotate: -20, opacity: 0 }}
          transition={{ ...POP, opacity: { duration: 0.15, delay: LAND_S - 0.3 }}}
        >
          <SeriesTile className={"h-32 w-32 rounded-[2.25rem] text-[5.25rem]"} series={series} />
        </motion.div>
      </div>
    </>
  )
}
