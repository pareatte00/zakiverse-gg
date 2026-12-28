"use client"

import { DropTitle, Glow, inHand, SPRING, Still } from "@/components/game/inbox/drops"
import { ClaimButton } from "@/components/game/claim-button"
import type { PackArt } from "@/lib/api/db/api.pack"
import { useQuiet } from "@/lib/hook/use-quiet"
import { AnimatePresence, motion, MotionConfig } from "framer-motion"
import { useEffect, useRef, useState } from "react"

const FIRST_MS = 350
/** How many times taller a pack is than wide. */
const TALL = 1.92
const GAP = 12
/** Up to here the packs end as a hand of cards, more of them end in rows. */
const HAND = 3

interface Stage {
  /** The pack that is being shown, alone in the middle. */
  big:   number
  /** All packs together at the end. */
  small: number
  cols:  number
}

function measure(total: number): Stage {
  const wide = Math.min(window.innerWidth, 480) - 32
  const high = window.innerHeight
  const cols = total <= HAND ? total : total <= 4 ? 2 : total <= 9 ? 3 : 4
  const rows = Math.ceil(total / cols)
  const small = total <= HAND
    ? Math.min(190, wide * 0.37, high * 0.25)
    : Math.min(150, (wide - GAP * (cols - 1)) / cols, (high * 0.62 / rows - GAP) / TALL)

  return { big: Math.min(240, wide * 0.68, high * 0.5 / TALL), small, cols }
}

/** Where a pack ends, from the middle of the screen. */
function endOf(index: number, total: number, { small, cols }: Stage) {
  if (total <= HAND) {
    const { x, y, rotate } = inHand(index, total)

    return { x: x * small, y: y * small, rotate }
  }

  const rows = Math.ceil(total / cols)
  const row = Math.floor(index / cols)
  const inRow = row === rows - 1 ? total - row * cols : cols

  return {
    x:      (index % cols - (inRow - 1) / 2) * (small + GAP),
    y:      (row - (rows - 1) / 2) * (small * TALL + GAP),
    rotate: 0,
  }
}

function placeOf(index: number, step: number, total: number, stage: Stage) {
  if (step < index) return { x: 0, y: window.innerHeight, rotate: 0, rotateY: -200, scale: 1, opacity: 1 }
  if (step === index) return { x: 0, y: 0, rotate: 0, rotateY: 0, scale: 1, opacity: 1 }

  return { ...endOf(index, total, stage), rotateY: 0, scale: stage.small / stage.big, opacity: step >= total ? 1 : 0.25 }
}

interface PackIntroProps {
  packs:   PackArt[]
  /** Leaves for the packs. */
  onClose: () => void
  /** Leaves early, back to where the intro was opened. isEarly: before the second pack. */
  onSkip:  (isEarly: boolean) => void
}

/** Shows every new pack, one for each tap, and then all of them together. */
export function PackIntro({ packs, onClose, onSkip }: PackIntroProps) {
  const total = packs.length
  const dialogRef = useRef<HTMLDivElement>(null)
  const [ stage ] = useState(() => measure(total))
  const [ step, setStep ] = useState(-1)
  // One pack has nothing to gather afterwards.
  const isDone = step >= total || (total === 1 && step === 0)
  const shown = packs[Math.max(0, Math.min(step, total - 1))]

  useQuiet(true)

  useEffect(() => {
    dialogRef.current?.focus()
    document.body.style.overflow = "hidden"

    const id = setTimeout(() => setStep((now) => Math.max(now, 0)), FIRST_MS)

    return () => {
      clearTimeout(id)
      document.body.style.overflow = ""
    }
  }, [])

  function next() {
    if (isDone) onClose()
    else setStep(step + 1)
  }

  return (
    <MotionConfig reducedMotion={"user"}>
      <motion.div
        aria-modal
        animate={{ opacity: 1 }}
        aria-label={"New packs"}
        className={"fixed inset-0 isolate z-[90] cursor-pointer select-none overflow-clip bg-stone-950 outline-none"}
        exit={{ opacity: 0, scale: 1.08 }}
        initial={{ opacity: 0 }}
        ref={dialogRef}
        role={"dialog"}
        tabIndex={-1}
        transition={{ duration: 0.3 }}
        onClick={next}
        onKeyDown={(e) => {
          if (e.key === "Escape") onSkip(step <= 0)
          else if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) next()
        }}
      >
        <Glow pack={isDone ? packs[0] : shown} />

        <motion.div
          animate={{ opacity: isDone ? 1 : 0, y: isDone ? 0 : -24 }}
          className={"absolute inset-x-0 top-[calc(5dvh+var(--safe-top))]"}
          initial={false}
          transition={SPRING}
        >
          <DropTitle className={"text-4xl"} count={total} />
        </motion.div>

        <div className={"absolute left-1/2 top-[47%] [perspective:1100px]"}>
          {packs.map((pack, i) => (
            <motion.div
              animate={placeOf(i, step, total, stage)}
              className={"absolute origin-center"}
              initial={placeOf(i, -1, total, stage)}
              key={pack.id}
              style={{ width: stage.big, height: stage.big * TALL, left: -stage.big / 2, top: -stage.big * TALL / 2, zIndex: step === i ? total + 9 : total <= HAND ? inHand(i, total).zIndex : i }}
              transition={{ type: "spring", stiffness: 150, damping: 20 }}
            >
              <Still pack={pack} />
            </motion.div>
          ))}
        </div>

        <div className={"absolute inset-x-0 bottom-0 mx-auto max-w-[480px] px-4 pb-[max(1.75rem,var(--safe-bottom))]"}>
          <AnimatePresence initial={false} mode={"wait"}>
            {isDone
              ? (
                <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} initial={{ opacity: 0, y: 24 }} key={"done"} transition={SPRING}>
                  <ClaimButton claiming={false} className={"h-13 w-full text-[1.0625rem]/5.5"} onClick={onClose}>{total > 1 ? "See packs" : "See pack"}</ClaimButton>
                </motion.div>
              )
              : (
                <motion.div animate={{ opacity: step < 0 ? 0 : 1 }} className={"flex h-13 items-center gap-4"} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key={"steps"} transition={{ duration: 0.15 }}>
                  <p aria-live={"polite"} className={"min-w-0 flex-1"}>
                    <span className={"line-clamp-2 text-lg font-semibold leading-tight text-stone-50"}>{shown.name}</span>
                    <span className={"block text-[0.8125rem]/4.5 tabular-nums text-stone-300"}>{`${Math.max(step, 0) + 1} of ${total}`}</span>
                  </p>

                  <button
                    className={"glass-island h-11 shrink-0 px-6 text-[0.9375rem]/5 font-semibold text-stone-50 transition-[scale] active:scale-95"}
                    type={"button"}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSkip(step <= 0)
                    }}
                  >
                    Skip
                  </button>
                </motion.div>
              )}
          </AnimatePresence>
        </div>
      </motion.div>
    </MotionConfig>
  )
}
