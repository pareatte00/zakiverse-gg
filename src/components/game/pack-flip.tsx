/* eslint-disable @next/next/no-img-element */
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { colorOf } from "@/components/game/series-tile"
import { cn } from "@/lib/utils"

/** The shape of the foil, the same as on a real pack. */
const SHAPE = "url(/foil/shape.webp) 0 0 / 100% 100% no-repeat"
const FLIP_SECONDS = 0.6
/** Between one pack and the next. */
const GAP_SECONDS = 0.16

/** A pack that does not say yet which one it is, in the colour of its series. */
function SecretPack({ series }: { series: string }) {
  return (
    <span className={"relative block aspect-[100/191.6] w-full overflow-hidden bg-[#1a1622]"} style={{ containerType: "inline-size", mask: SHAPE, WebkitMask: SHAPE }}>
      {/* The colour of the series, as a light behind the mark */}
      <span className={cn("absolute inset-0 bg-gradient-to-b opacity-70", colorOf(series))} />
      <span className={"absolute inset-0 bg-[radial-gradient(58cqw_at_50%_54%,transparent,#1a1622)]"} />
      <span className={"absolute inset-x-0 top-0 h-[18.5cqw] bg-gradient-to-b from-stone-200 to-stone-500"} />
      <span className={"absolute left-1/2 top-[5.4cqw] size-[7.7cqw] -translate-x-1/2 rounded-full bg-stone-900"} />
      <span className={"absolute inset-x-0 bottom-0 h-[4.6cqw] bg-gradient-to-b from-stone-500 to-stone-200"} />
      <span className={"absolute inset-x-0 top-[69cqw] text-center text-[68cqw] font-extrabold leading-none text-stone-50 [text-shadow:0_2cqw_6cqw_rgb(0_0_0/0.6)]"}>?</span>
      <img alt={""} className={"absolute inset-0 h-full w-full mix-blend-screen"} draggable={false} src={"/foil/light-4.webp"} />
    </span>
  )
}

interface PackFlipProps {
  series:   string
  /** Shows only that there is a pack. It turns over when this ends. */
  isSecret: boolean
  /** How many packs turn over before this one. */
  order:    number
  children: ReactNode
}

/** A pack that waits as a secret and then turns over, once. */
export function PackFlip({ series, isSecret, order, children }: PackFlipProps) {
  const turned = useMotionValue(isSecret ? 0 : 1)
  const isStill = useReducedMotion()
  const [ hasBack, setHasBack ] = useState(isSecret)
  const delay = useRef(0)
  // Two halves of a turn, with the other side from the middle on. Nothing has to be drawn from behind.
  const rotateY = useTransform(turned, (at) => at < 0.5 ? at * 180 : (at - 1) * 180)
  const scale = useTransform(turned, [ 0, 0.5, 1 ], [ 1, 1.08, 1 ])
  const back = useTransform(turned, (at) => at < 0.5 ? "visible" as const : "hidden" as const)
  const front = useTransform(turned, (at) => at < 0.5 ? "hidden" as const : "visible" as const)
  const shine = useTransform(turned, [ 0.5, 0.55, 1 ], [ 0, 0.75, 0 ])

  useEffect(() => {
    delay.current = Math.min(order, 3) * GAP_SECONDS
  })

  // Before the screen is painted, so a new pack is never seen first
  useLayoutEffect(() => {
    if (isSecret) {
      turned.set(0)
      setHasBack(true)

      return
    }

    if (turned.get() === 1) return

    const move = animate(turned, 1, isStill ? { duration: 0 } : { duration: FLIP_SECONDS, delay: delay.current, ease: [ 0.45, 0, 0.2, 1 ] })

    void move.then(() => setHasBack(false))

    return () => move.stop()
  }, [ isSecret, isStill, turned ])

  return (
    <motion.span className={"relative block"} style={hasBack ? { rotateY, scale, transformPerspective: 900 } : undefined}>
      <motion.span aria-hidden={isSecret} className={"block"} style={{ visibility: hasBack ? front : "visible" }}>{children}</motion.span>

      {hasBack && (
        <>
          <motion.span className={"absolute inset-x-0 top-0 block"} style={{ visibility: back }}>
            <SecretPack series={series} />
          </motion.span>

          <motion.span className={"pointer-events-none absolute inset-x-0 top-0 block aspect-[100/191.6] bg-white"} style={{ opacity: shine, mask: SHAPE, WebkitMask: SHAPE }} />
        </>
      )}
    </motion.span>
  )
}
