"use client"

/* eslint-disable @next/next/no-img-element */
import { ClaimButton } from "@/components/game/claim-button"
import type { CardPayload } from "@/lib/api/db/api.card"
import { cn } from "@/lib/utils"
import { motion, useAnimate, useReducedMotion } from "framer-motion"
import { useEffect, useState } from "react"

const SIDE_BUTTON = "flex h-12 shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 text-[0.9375rem]/5 font-medium text-stone-50 transition-[scale] duration-150 active:scale-95"

interface CombineTrayProps {
  picked:    CardPayload[]
  /** How many cards the set takes. */
  size:      number
  /** What the last try or hint said. */
  message:   string
  /** Goes up with every wrong try, which shakes the cards. */
  misses:    number
  /** Cards of the set the player paid to know. */
  hints:     string[]
  hintPrice: number
  /** What the API is being asked. */
  busy:      "combine" | "hint" | null
  onRemove:  (card: CardPayload) => void
  /** Leave out once there is nothing left to tell. */
  onHint?:   () => void
  onCombine: () => void
}

/** At the bottom of the collection while combining: the chosen cards, and the answer to each try. */
export function CombineTray({ picked, size, message, misses, hints, hintPrice, busy, onRemove, onHint, onCombine }: CombineTrayProps) {
  const [ row, animate ] = useAnimate<HTMLDivElement>()
  const isReduced = useReducedMotion()
  const count = picked.length
  /** Coins are only spent after a yes. */
  const [ isAsking, setIsAsking ] = useState(false)

  // The newest card stays in sight.
  useEffect(() => {
    row.current?.children[Math.max(0, count - 1)]?.scrollIntoView({ block: "nearest", inline: "center", behavior: isReduced ? "auto" : "smooth" })
  }, [ count, isReduced, row ])

  useEffect(() => {
    if (misses && !isReduced && row.current) void animate(row.current, { x: [ 0, -8, 7, -5, 3, 0 ] }, { duration: 0.35 })
  }, [ animate, isReduced, misses, row ])

  return (
    <motion.div animate={{ y: 0, opacity: 1 }} className={"pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] px-3 pb-[max(0.75rem,var(--safe-bottom))]"} exit={{ y: "100%", opacity: 0 }} initial={{ y: "100%", opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
      <div className={"glass-panel pointer-events-auto p-4"}>
        <p aria-live={"polite"} className={"text-[0.9375rem]/5 font-medium text-stone-50"}>
          {isAsking ? `Spend ${hintPrice} coins to see one card's name?` : message}
          {hints.length > 0 && <span className={"mt-0.5 block text-amber-200"}>{`Hint: ${hints.join(", ")}`}</span>}
        </p>

        {/* Swipes sideways once there are more cards than fit. */}
        <div className={"-mx-4 mt-3 flex h-18 gap-2 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]"} ref={row}>
          {picked.map((card) => (
            <motion.button animate={{ scale: 1 }} aria-label={`Take out ${card.name}`} className={"h-18 w-12 shrink-0 overflow-hidden rounded-lg border border-amber-300/70"} initial={{ scale: 0.6 }} key={card.id} transition={{ duration: 0.15 }} type={"button"} whileTap={{ scale: 0.9 }} onClick={() => onRemove(card)}>
              <img alt={""} className={"h-full w-full object-cover object-[50%_12%]"} src={card.image} />
            </motion.button>
          ))}

          {Array.from({ length: size - picked.length }, (_, i) => <span aria-hidden className={"h-18 w-12 shrink-0 rounded-lg border border-dashed border-white/35 bg-black/25"} key={`empty-${i}`} />)}
        </div>

        {isAsking
          ? (
            // No is where the hint button was, so a double tap never spends anything.
            <div className={"mt-3 flex items-center gap-2"}>
              <button className={cn(SIDE_BUTTON, "px-6")} type={"button"} onClick={() => setIsAsking(false)}>Cancel</button>

              <ClaimButton
                claiming={false}
                className={"h-12 min-w-0 flex-1 text-[1.0625rem]/5.5"}
                onClick={() => {
                  setIsAsking(false)
                  onHint?.()
                }}
              >
                <span className={"flex items-center gap-1.5"}>
                  Spend
                  <img alt={"coins"} className={"h-5 w-5"} src={"/coin.svg"} />
                  {hintPrice}
                </span>
              </ClaimButton>
            </div>
          )
          : (
            <div className={"mt-3 flex items-center gap-2"}>
              {onHint && (
                <button aria-label={`Hint for ${hintPrice} coins`} className={cn(SIDE_BUTTON, "disabled:opacity-40")} disabled={busy !== null} type={"button"} onClick={() => setIsAsking(true)}>
                  Hint
                  <img alt={""} className={"h-5 w-5"} src={"/coin.svg"} />
                  {hintPrice}
                </button>
              )}

              <ClaimButton claiming={busy === "combine"} className={"h-12 min-w-0 flex-1 text-[1.0625rem]/5.5"} disabled={picked.length < size || busy !== null} onClick={onCombine}>Combine</ClaimButton>
            </div>
          )}
      </div>
    </motion.div>
  )
}
