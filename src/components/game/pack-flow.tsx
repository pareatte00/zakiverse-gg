"use client"

import { PackCard } from "@/components/game/pack-card"
import { PackFlip } from "@/components/game/pack-flip"
import type { PackArt } from "@/lib/api/db/api.pack"
import { motion, type MotionValue, useReducedMotion } from "framer-motion"
import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react"

interface PackFlowProps<T extends PackArt> {
  packs:     T[]
  width:     number
  /** How much of the packs at the sides shows, 1 without it. */
  beside?:   MotionValue<number>
  /** The series they belong to, and the ids of the packs that still are a secret. */
  flip?:     { series: string, secrets: string[] }
  /** Something covers them, so the pack in the middle stands still. */
  isPaused?: boolean
  /** The pack in the middle has changed. */
  onChange:  (index: number) => void
  /** A tap on the middle pack. A tap on another one brings it to the middle. */
  onSelect:  (pack: T) => void
}

/** Further than this, a press is a drag and not a tap. */
const DRAG_FROM = 6
/** How far a flick carries on, in milliseconds of its speed. */
const GLIDE_MS = 260
/** Packs further from the middle than this are off the screen and not drawn. The next one is ready before it comes in. */
const DRAWN = 2.5

/** Packs you swipe through: the middle one is big, the ones beside it turn away, a little higher to stay clear of the corners below. */
export function PackFlow<T extends PackArt>({ packs, width, beside, flip, isPaused, onChange, onSelect }: PackFlowProps<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const [ at, setAt ] = useState(0)
  const middle = useRef(0)
  const isStill = useReducedMotion()
  const drag = useRef<{ x: number, left: number, speed: number, lastX: number, lastAt: number, isMoving: boolean } | null>(null)

  useEffect(() => {
    const box = ref.current
    if (!box) return

    const draw = () => {
      const middle = box.scrollLeft + box.clientWidth / 2
      // All of them measured before the first one moves, or the browser works out the page again for each.
      const items = ([ ...box.children ] as HTMLElement[]).map((item) => ({ item, off: (item.offsetLeft + item.offsetWidth / 2 - middle) / item.offsetWidth }))
      let best = 0
      let near = Infinity

      items.forEach(({ item, off }, i) => {
        const by = Math.max(-1.5, Math.min(1.5, off))
        const inner = item.firstElementChild as HTMLElement
        const isNear = Math.abs(off) < DRAWN

        inner.style.visibility = isNear ? "" : "hidden"
        if (!isNear) return

        inner.style.transform = `perspective(800px) translate(${-by * 18}%, ${-Math.abs(by) * 8}%) rotateY(${-by * 32}deg) scale(${1 - Math.abs(by) * 0.28})`
        inner.style.filter = by === 0 ? "" : `brightness(${1 - Math.abs(by) * 0.45})`
        item.style.zIndex = String(10 - Math.round(Math.abs(off) * 2))

        if (Math.abs(off) < near) {
          near = Math.abs(off)
          best = i
        }
      })

      setAt(best)
    }

    draw()
    box.addEventListener("scroll", draw, { passive: true })
    window.addEventListener("resize", draw)

    return () => {
      box.removeEventListener("scroll", draw)
      window.removeEventListener("resize", draw)
    }
  }, [ packs ])

  useEffect(() => {
    middle.current = at
    onChange(at)
  }, [ at, onChange ])

  // A new size moves every pack, so bring the same one back to the middle.
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = middle.current * width
  }, [ width ])

  const goTo = (index: number) => ref.current?.scrollTo({ left: index * width, behavior: isStill ? "auto" : "smooth" })

  // A finger scrolls by itself. This is the same for a mouse.
  function handleDown(e: PointerEvent) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return

    drag.current = { x: e.clientX, left: ref.current.scrollLeft, speed: 0, lastX: e.clientX, lastAt: e.timeStamp, isMoving: false }
  }

  function handleMove(e: PointerEvent) {
    const from = drag.current
    const box = ref.current
    if (!from || !box) return

    if (!from.isMoving) {
      if (Math.abs(e.clientX - from.x) < DRAG_FROM) return

      from.isMoving = true
      box.setPointerCapture(e.pointerId)
      box.style.scrollSnapType = "none"
    }

    const took = Math.max(1, e.timeStamp - from.lastAt)

    from.speed += ((e.clientX - from.lastX) / took - from.speed) * Math.min(1, took / 40)
    from.lastX = e.clientX
    from.lastAt = e.timeStamp
    box.scrollLeft = from.left - (e.clientX - from.x)
  }

  function handleEnd(e: PointerEvent) {
    const from = drag.current
    const box = ref.current

    drag.current = null
    if (!from?.isMoving || !box) return

    const speed = e.timeStamp - from.lastAt > 80 ? 0 : from.speed
    const to = Math.max(0, Math.min(packs.length - 1, Math.round((box.scrollLeft - speed * GLIDE_MS) / width)))
    // Snapping comes back once it has stopped, or it would jump there.
    const settle = () => {
      if (!drag.current) box.style.scrollSnapType = ""
    }

    goTo(to)

    if (Math.abs(box.scrollLeft - to * width) < 1) settle()
    else {
      box.addEventListener("scrollend", settle, { once: true })
      // Older versions of Safari never say that it ended
      setTimeout(settle, 800)
    }
  }

  // The row cuts off what is taller than itself, so it keeps room for a tilted pack without moving what is around it.
  return (
    <div
      className={"relative -my-10 flex cursor-grab snap-x snap-mandatory overflow-x-auto py-12 [scrollbar-width:none] active:cursor-grabbing"}
      ref={ref}
      style={{ paddingInline: `calc(50% - ${width / 2}px)` }}
      onDragStart={(e) => e.preventDefault()}
      onPointerCancel={handleEnd}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleEnd}
    >
      {packs.map((pack, i) => (
        <motion.button
          aria-label={flip?.secrets.includes(pack.id) ? "New pack" : i === at ? `Open ${pack.name}` : `Show ${pack.name}`}
          className={"relative shrink-0 cursor-[inherit] snap-center"}
          key={pack.id}
          style={{ width, opacity: i === at ? 1 : beside ?? 1 }}
          type={"button"}
          onClick={() => {
            if (i === at) onSelect(pack)
            else goTo(i)
          }}
        >
          <span className={"block"}>
            {flip
              ? (
                <PackFlip isSecret={flip.secrets.includes(pack.id)} order={Math.abs(i - at)} series={flip.series}>
                  <PackCard pack={pack} tiltEnabled={i === at && !isPaused && !flip.secrets.includes(pack.id)} />
                </PackFlip>
              )
              : <PackCard pack={pack} tiltEnabled={i === at && !isPaused} />}
          </span>
        </motion.button>
      ))}
    </div>
  )
}
