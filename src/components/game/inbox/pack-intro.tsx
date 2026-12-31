"use client"

import { EventIcon } from "@/components/game/event-icon"
import { EventStage } from "@/components/game/inbox/event-stage"
import { DropTitle, Glow, inHand, SPRING, Still } from "@/components/game/inbox/drops"
import { SeriesDrop } from "@/components/game/inbox/series-drop"
import { ClaimButton } from "@/components/game/claim-button"
import { SeriesTile, seriesOf } from "@/components/game/series-tile"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { newSeriesOf } from "@/lib/series-met"
import { useQuiet } from "@/lib/hook/use-quiet"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion, MotionConfig } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"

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

function placeOf(index: number, step: number, total: number, stage: Stage, isEvent: boolean) {
  // An event's packs come down from above, the others spin up from below.
  if (step < index && isEvent) return { x: 0, y: -window.innerHeight, rotate: index % 2 ? 16 : -16, rotateY: 0, scale: 1.15, opacity: 1 }
  if (step < index) return { x: 0, y: window.innerHeight, rotate: 0, rotateY: -200, scale: 1, opacity: 1 }
  if (step === index) return { x: 0, y: 0, rotate: 0, rotateY: 0, scale: 1, opacity: 1 }

  return { ...endOf(index, total, stage), rotateY: 0, scale: stage.small / stage.big, opacity: step >= total ? 1 : 0.25 }
}

const letterOf = (pack: PackPayload) => pack.event ? null : seriesOf(pack.pool_name ?? "")

/** The packs of an event first, then every series in order, then the ones without a series. */
function partsOf(packs: PackPayload[]) {
  const letters = [ ...new Set(packs.map(letterOf).filter((letter) => letter !== null)) ].sort()

  return [
    packs.filter((pack) => pack.event),
    ...letters.map((letter) => packs.filter((pack) => letterOf(pack) === letter)),
    packs.filter((pack) => !pack.event && letterOf(pack) === null),
  ].filter((part) => part.length > 0)
}

interface PackIntroProps {
  packs:      PackPayload[]
  /** Covers the screen at once, so nothing behind it gives the packs away. */
  isInstant?: boolean
  /** Leaves for the packs. */
  onClose:    () => void
  /** Leaves early, back to where the intro was opened. isEarly: before the second pack. */
  onSkip:     (isEarly: boolean) => void
}

function SkipButton({ children, className, onSkip }: { children: string, className?: string, onSkip: () => void }) {
  return (
    <button
      className={cn("glass-island h-11 shrink-0 px-5 text-[0.9375rem]/5 font-semibold text-stone-50 transition-[scale] active:scale-95", className)}
      type={"button"}
      onClick={(e) => {
        e.stopPropagation()
        onSkip()
      }}
    >
      {children}
    </button>
  )
}

/** Shows every new pack, one for each tap, and then all of them together. Every series has a part of its own, after the one of the events. */
export function PackIntro({ packs: all, isInstant = false, onClose, onSkip }: PackIntroProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [ parts ] = useState(() => partsOf(all))
  const [ part, setPart ] = useState(0)
  const [ step, setStep ] = useState(-1)
  /** The series that come for the first time. Their packs are not shown, Home does that. */
  const [ newSeries ] = useState(() => isInstant ? newSeriesOf(all) : [])
  const packs = parts[part]
  const following = parts[part + 1]
  const followingLetter = following && letterOf(following[0])
  const letter = letterOf(packs[0])
  const isDrop = letter !== null && newSeries.includes(letter)
  const total = isDrop ? 1 : packs.length
  const stage = useMemo(() => measure(total), [ total ])
  // One pack has nothing to gather afterwards.
  const isDone = step >= total || (total === 1 && step === 0)
  const shown = packs[Math.max(0, Math.min(step, total - 1))]
  const { event } = shown
  const behind = isDone ? packs[0] : shown
  const isEarly = part === 0 && step <= 0

  useQuiet(true)

  useEffect(() => {
    dialogRef.current?.focus()
    document.body.style.overflow = "hidden"

    return () => {
      document.body.style.overflow = ""
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => setStep((now) => Math.max(now, 0)), FIRST_MS)

    return () => clearTimeout(id)
  }, [ part ])

  function next() {
    if (!isDone) setStep(step + 1)
    else if (!following) onClose()
    else {
      setPart(part + 1)
      setStep(-1)
    }
  }

  return (
    <MotionConfig reducedMotion={"user"}>
      <motion.div
        aria-modal
        animate={{ opacity: 1 }}
        aria-label={"New packs"}
        className={"fixed inset-0 isolate z-[90] cursor-pointer select-none overflow-clip bg-stone-950 outline-none"}
        exit={{ opacity: 0, scale: 1.08 }}
        initial={{ opacity: isInstant ? 1 : 0 }}
        ref={dialogRef}
        role={"dialog"}
        tabIndex={-1}
        transition={{ duration: 0.3 }}
        onClick={next}
        onKeyDown={(e) => {
          if (e.key === "Escape") onSkip(isEarly)
          else if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) next()
        }}
      >
        <AnimatePresence>
          {!isDrop && <Glow key={behind.id} pack={behind} />}
        </AnimatePresence>

        <AnimatePresence>
          {event && (
            <motion.div animate={{ opacity: 1 }} className={"absolute inset-0"} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key={"event"} transition={{ duration: 0.4 }}>
              <EventStage burst={step} event={event} />
            </motion.div>
          )}
        </AnimatePresence>

        {isDrop && step >= 0 && <SeriesDrop key={`drop-${part}`} series={letter} />}

        {!isDrop && (
          <motion.div
            animate={{ opacity: isDone || event || letter ? 1 : 0, y: isDone || event || letter ? 0 : -24 }}
            className={"absolute inset-x-0 top-[calc(5dvh+var(--safe-top))]"}
            initial={{ opacity: 0, y: -24 }}
            key={`title-${part}`}
            transition={SPRING}
          >
            {event && (
              <span className={"mb-1 flex justify-center"}>
                <EventIcon event={event} size={56} />
              </span>
            )}

            {letter
              ? (
                <span className={"flex items-center justify-center gap-3"}>
                  <SeriesTile className={"h-12 w-12 rounded-2xl text-3xl"} series={letter} />

                  <span>
                    <span className={"block text-2xl font-bold text-stone-50"}>{`Series ${letter}`}</span>
                    <span className={"block text-[0.9375rem]/5 font-semibold text-amber-300"}>{`${total} new ${total > 1 ? "packs" : "pack"}`}</span>
                  </span>
                </span>
              )
              : <DropTitle className={"text-4xl"} count={total} isEvent={!!event} />}
          </motion.div>
        )}

        <AnimatePresence>
          <motion.div
            className={"absolute left-1/2 top-[47%] [perspective:1100px]"}
            exit={{ opacity: 0, y: "-60dvh" }}
            key={part}
            transition={{ duration: 0.3, ease: "easeIn" }}
          >
            {!isDrop && packs.map((pack, i) => (
              <motion.div
                animate={placeOf(i, step, total, stage, !!event)}
                className={"absolute origin-center"}
                initial={placeOf(i, -1, total, stage, !!event)}
                key={pack.id}
                style={{ width: stage.big, height: stage.big * TALL, left: -stage.big / 2, top: -stage.big * TALL / 2, zIndex: step === i ? total + 9 : total <= HAND ? inHand(i, total).zIndex : i }}
                transition={event ? { type: "spring", stiffness: 170, damping: 15 } : { type: "spring", stiffness: 150, damping: 20 }}
              >
                <Still pack={pack} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        <div className={"absolute inset-x-0 bottom-0 mx-auto max-w-[480px] px-4 pb-[max(1.75rem,var(--safe-bottom))]"}>
          <AnimatePresence initial={false} mode={"wait"}>
            {isDone
              ? (
                <motion.div animate={{ opacity: 1, y: 0 }} className={"flex items-center gap-3"} exit={{ opacity: 0 }} initial={{ opacity: 0, y: 24 }} key={`done-${part}`} transition={SPRING}>
                  <ClaimButton
                    claiming={false}
                    className={"h-13 min-w-0 flex-1 text-[1.0625rem]/5.5"}
                    onClick={(e) => {
                      e.stopPropagation()
                      next()
                    }}
                  >{following ? `Next: ${followingLetter ? `Series ${followingLetter}` : "New packs"}` : isDrop ? "Take a look" : total > 1 ? "See packs" : "See pack"}
                  </ClaimButton>

                  {following && <SkipButton onSkip={() => onSkip(isEarly)}>Skip all</SkipButton>}
                </motion.div>
              )
              : (
                <motion.div animate={{ opacity: step < 0 ? 0 : 1 }} className={"space-y-3"} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key={`steps-${part}`} transition={{ duration: 0.15 }}>
                  <p aria-live={"polite"} className={"text-center"}>
                    <span className={"line-clamp-2 text-lg font-semibold leading-tight text-stone-50"}>{!isDrop && shown.name}</span>
                    <span className={"block text-[0.8125rem]/4.5 tabular-nums text-stone-300"}>{`${Math.max(step, 0) + 1} of ${total}`}</span>
                  </p>

                  {/* To all packs of this part, or out of the whole intro */}
                  <div className={"flex gap-3"}>
                    <SkipButton className={"flex-1"} onSkip={() => setStep(total)}>Skip</SkipButton>
                    <SkipButton className={"flex-1"} onSkip={() => onSkip(isEarly)}>Skip all</SkipButton>
                  </div>
                </motion.div>
              )}
          </AnimatePresence>
        </div>
      </motion.div>
    </MotionConfig>
  )
}
