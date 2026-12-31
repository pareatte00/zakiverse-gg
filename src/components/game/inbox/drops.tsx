"use client"

import { PackCard } from "@/components/game/pack-card"
import type { PackArt } from "@/lib/api/db/api.pack"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

/** More packs than this are only counted. */
export const MAX_SHOWN = 3

export const SPRING = { type: "spring", stiffness: 210, damping: 22 } as const

/** `more` counts the packs that are not shown. */
export function DropTitle({ count, more = 0, isEvent = false, className }: { count: number, more?: number, isEvent?: boolean, className?: string }) {
  const kind = isEvent ? "Event" : "New"

  return (
    <span className={cn("flex items-center justify-center gap-3 text-2xl", className)}>
      <span
        className={"whitespace-nowrap uppercase leading-none text-amber-300"}
        style={{ fontFamily: "var(--font-zaki)", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.75))" }}
      >
        {count > 1 ? `${kind} packs` : `${kind} pack`}
      </span>

      {more > 0 && <span className={"rounded-full bg-black/45 px-3 py-1 text-[0.9375rem]/5 font-semibold tabular-nums text-stone-50"}>{`+${more} more`}</span>}
    </span>
  )
}

/** The art of a pack, out of focus, behind everything else. It stays until the next one covers it, or the screen would go black in between. */
export const Glow = ({ pack }: { pack: PackArt }) => (
  <motion.span
    animate={{ opacity: 0.6 }}
    className={"absolute inset-0 -z-10 scale-125 bg-cover bg-center blur-2xl"}
    exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.3 }}}
    initial={{ opacity: 0 }}
    style={{ backgroundImage: `url(${pack.image})` }}
    transition={{ duration: 0.5 }}
  />
)

export const Still = ({ pack }: { pack: PackArt }) => (
  <div className={"pointer-events-none"}>
    <PackCard pack={pack} tiltEnabled={false} />
  </div>
)

/** Where a pack sits in the hand, in widths of a pack. */
export const inHand = (index: number, total: number) => {
  const off = index - (total - 1) / 2

  return { x: off * 0.69, y: Math.abs(off) * 0.125, rotate: off * 11, zIndex: 5 - Math.round(Math.abs(off)) }
}

const PACK_WIDTH = 128

/** A pack that is not given away yet. */
export const Secret = ({ isBlank = false }: { isBlank?: boolean }) => <span aria-hidden className={"flex aspect-[1/1.92] w-full items-center justify-center rounded-2xl border-2 border-dashed border-violet-300/60 bg-[#241b3d] text-5xl font-bold text-violet-200"}>{!isBlank && "?"}</span>

/** New packs in the inbox: they come up from below and open like a hand of cards. isSecret: the intro shows which ones. */
export function DropBanner({ packs, isSecret, onSee }: { packs: PackArt[], isSecret: boolean, onSee: () => void }) {
  const shown = packs.slice(0, MAX_SHOWN)

  return (
    <div className={"relative isolate shrink-0 overflow-clip rounded-3xl border border-white/15 bg-stone-950"}>
      <button aria-label={`${packs.length} new packs`} className={"relative block h-64 w-full"} data-secret={isSecret || undefined} type={"button"} onClick={onSee}>
        {!isSecret && <Glow key={shown[0].id} pack={shown[0]} />}
        <DropTitle className={"absolute inset-x-0 top-4 h-7"} count={packs.length} more={packs.length - shown.length} />

        {shown.map((pack, i) => {
          const { x, y, rotate, zIndex } = inHand(i, shown.length)

          return (
            <motion.span
              animate={{ x: x * PACK_WIDTH, y: y * PACK_WIDTH, rotate }}
              className={"absolute left-1/2 top-16 block origin-bottom"}
              initial={{ y: 260, x: 0, rotate: 0 }}
              key={pack.id}
              style={{ width: PACK_WIDTH, marginLeft: -PACK_WIDTH / 2, zIndex }}
              transition={{ ...SPRING, delay: 0.25 + Math.abs(x) * 0.17 }}
            >
              {isSecret ? <Secret /> : <Still pack={pack} />}
            </motion.span>
          )
        })}
      </button>
    </div>
  )
}
