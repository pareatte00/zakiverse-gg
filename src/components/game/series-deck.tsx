import { PackFlow } from "@/components/game/pack-flow"
import { SeriesTile } from "@/components/game/series-tile"
import type { PackArt } from "@/lib/api/db/api.pack"
import { cn } from "@/lib/utils"
import { animate, motion, type MotionValue, type PanInfo, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react"

/** A swipe this far, or this fast, goes to another series. */
const SWIPE_PX = 50
const SWIPE_SPEED = 400
/** How long a move takes, about. */
const SETTLE_MS = 450
/** Less than this is not yet a way to go. */
const LOCK_PX = 6
/** How big the series above and below are while they wait. */
const WAIT_SCALE = 0.68
/** A pack is a little over twice as high as wide. A row starts this much above it, as room to tilt. */
const heightOf = (width: number) => width * 2.03
const ROW_TOP = 8
/** From the top of a row to the next one. */
const stepOf = (width: number) => heightOf(width) + 26

interface Row<T> {
  series:  string | null
  /** The ids of its packs that are new today and have not turned over yet. */
  secrets: string[]
  packs:   T[]
}

interface SeriesDeckProps<T extends PackArt> {
  rows:     Array<Row<T>>
  /** Goes on past the last row, which is followed by the first. */
  turn:     number
  width:    number
  isPaused: boolean
  /** There is room for the end of the series above. */
  hasAbove: boolean
  onTurn:   (turn: number) => void
  /** Another pack of a row is in the middle. */
  onChange: (turn: number, at: number) => void
  onSelect: (pack: T) => void
}

/** The packs of every series, one row above the other. The ones above and below look out from behind the current one, and take its place in a single move. */
export function SeriesDeck<T extends PackArt>({ rows, turn, width, isPaused, hasAbove, onTurn, onChange, onSelect }: SeriesDeckProps<T>) {
  const pos = useMotionValue(turn)
  const isStill = useReducedMotion()
  const pan = useRef<{ from: number, isUpDown: boolean | null }>({ from: turn, isUpDown: null })
  const isSwiped = useRef(false)
  const canSwipe = rows.length > 1
  const step = stepOf(width)
  const settle = useCallback((to: number, speed = 0) => {
    if (isStill) pos.set(to)
    else animate(pos, to, { type: "spring", stiffness: 240, damping: 31, velocity: speed })
  }, [ isStill, pos ])

  useEffect(() => settle(turn), [ settle, turn ])

  /** Where the rows two away were made for. New ones wait until the move is over. */
  const [ ready, setReady ] = useState(turn)

  useEffect(() => {
    const id = setTimeout(() => startTransition(() => setReady(turn)), SETTLE_MS)

    return () => clearTimeout(id)
  }, [ turn ])

  const slots = canSwipe ? [ -2, -1, 0, 1, 2 ].map((by) => turn + by).filter((slot) => Math.abs(slot - turn) < 2 || Math.abs(slot - ready) <= 2) : [ turn ]

  function handlePan(_: unknown, { offset }: PanInfo) {
    const { current } = pan

    if (current.isUpDown === null && Math.max(Math.abs(offset.x), Math.abs(offset.y)) > LOCK_PX) {
      current.isUpDown = Math.abs(offset.y) > Math.abs(offset.x)

      if (current.isUpDown) {
        pos.stop()
        current.from = pos.get() + offset.y / step
        isSwiped.current = true
      }
    }
    if (current.isUpDown) pos.set(Math.max(turn - 1, Math.min(turn + 1, current.from - offset.y / step)))
  }

  function handlePanEnd(_: unknown, { offset, velocity }: PanInfo) {
    if (!pan.current.isUpDown) return

    setTimeout(() => {
      isSwiped.current = false
    }, 100)

    const isFar = Math.abs(offset.y) > SWIPE_PX || Math.abs(velocity.y) > SWIPE_SPEED

    if (isFar) onTurn(turn + (offset.y < 0 ? 1 : -1))
    else settle(turn, -velocity.y / step)
  }

  // Up and down is for the series, so the page does not move or reload under the finger
  return (
    <motion.div
      className={cn("pointer-events-auto grid", canSwipe && "touch-pan-x [&_*]:touch-pan-x")}
      onClickCapture={(e) => {
        // The end of a swipe is not a tap on the pack
        if (isSwiped.current) e.stopPropagation()
      }}
      onPan={canSwipe ? handlePan : undefined}
      onPanEnd={canSwipe ? handlePanEnd : undefined}
      onPanStart={() => {
        pan.current = { from: turn, isUpDown: null }
      }}
    >
      {slots.map((slot) => (
        <DeckRow
          hasAbove={hasAbove}
          isPaused={isPaused}
          key={slot}
          pos={pos}
          row={rows[(slot % rows.length + rows.length) % rows.length]}
          slot={slot}
          state={slot === turn ? "current" : Math.abs(slot - turn) === 1 ? "waiting" : "hidden"}
          step={step}
          width={width}
          onChange={onChange}
          onSelect={onSelect}
          onTurn={onTurn}
        />
      ))}
    </motion.div>
  )
}

interface DeckRowProps<T extends PackArt> extends Omit<SeriesDeckProps<T>, "rows" | "turn"> {
  row:   Row<T>
  slot:  number
  pos:   MotionValue<number>
  step:  number
  state: "current" | "waiting" | "hidden"
}

function DeckRowView<T extends PackArt>({ row, slot, pos, step, state, width, isPaused, hasAbove, onTurn, onChange, onSelect }: DeckRowProps<T>) {
  /** 0 in its place, 1 while it waits below, -1 above. */
  const off = useTransform(pos, (at) => slot - at)
  const above = ROW_TOP - (hasAbove ? 12 : 44) - WAIT_SCALE * (ROW_TOP + heightOf(width))
  const y = useTransform(off, [ -2, -1, 0, 1, 2 ], [ above - 90, above, 0, step, step + 170 ])
  const scale = useTransform(off, [ -1, 0, 1 ], [ WAIT_SCALE, 1, WAIT_SCALE ])
  /** Darker while it waits: the page behind is nearly black, and this is far lighter work than a filter. */
  const opacity = useTransform(off, [ -1, 0, 1 ], [ 0.6, 1, 0.6 ])
  const beside = useTransform(off, [ -0.7, 0, 0.7 ], [ 0, 1, 0 ])
  const upper = useTransform(off, [ 0.7, 1 ], [ 0, 1 ])
  const lower = useTransform(off, [ -1.12, -1, -0.7 ], [ 0, 1, 0 ])
  const visibility = useTransform(off, (value) => Math.abs(value) >= 2 ? "hidden" as const : "visible" as const)
  const { series, secrets } = row
  const flip = useMemo(() => series ? { series, secrets } : undefined, [ series, secrets ])
  const handleChange = useCallback((at: number) => onChange(slot, at), [ onChange, slot ])

  return (
    <motion.div className={cn("pointer-events-none relative min-w-0 origin-top will-change-transform [grid-area:1/1]", state === "waiting" && "z-10")} style={{ y, scale, visibility }}>
      {/* Wider than the screen, so the packs at the sides are not cut off while the row is small */}
      <motion.div className={cn("-mx-[25%]", state === "current" && "pointer-events-auto")} inert={state !== "current"} style={{ opacity }}>
        <PackFlow beside={beside} flip={flip} isPaused={isPaused || state !== "current"} key={row.packs.map((pack) => pack.id).join()} packs={row.packs} width={width} onChange={handleChange} onSelect={onSelect} />
      </motion.div>

      {state !== "current" && row.series && (
        <button aria-label={`Show Series ${row.series}`} className={"pointer-events-auto absolute inset-y-0 left-1/2 -translate-x-1/2"} inert={state !== "waiting"} style={{ width }} type={"button"} onClick={() => onTurn(slot)} />
      )}

      {row.series && [ { opacity: upper, className: "top-6" }, { opacity: lower, className: "bottom-6" } ].map(({ opacity, className }) => (
        <motion.span aria-hidden className={cn("absolute left-1/2 flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/75 pl-1.5 pr-3 text-[0.8125rem]/4.5 font-semibold text-stone-50", className)} key={className} style={{ x: "-50%", scale: 1 / WAIT_SCALE, opacity }}>
          <span className={"flex size-5.5 items-center justify-center"}>
            <span className={"scale-60"}>
              <SeriesTile series={row.series ?? ""} />
            </span>
          </span>
          Series

          {" "}
          {row.series}
        </motion.span>
      ))}
    </motion.div>
  )
}

/** Only draws again when something about its own row changes. */
const DeckRow = memo(DeckRowView) as typeof DeckRowView
