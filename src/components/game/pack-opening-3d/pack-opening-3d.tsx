"use client"

import { MAX_CARD_LEVEL } from "@/components/game/card-level"
import { EventParticles } from "@/components/game/event-effect"
import { CardCover, CLIMBS_AFTER } from "@/components/game/pack-opening-3d/card-cover"
import { landsAfter } from "@/components/game/pack-opening-3d/entrance"
import { dispose, loadTextures, prepare } from "@/components/game/pack-opening-3d/load"
import { Release } from "@/components/game/pack-opening-3d/release"
import { sharpness, Sharpness } from "@/components/game/pack-opening-3d/sharpness"
import { clampPeel, coverSize, type Hand, Stage, type Textures, visibleHeight, ZOOM } from "@/components/game/pack-opening-3d/stage"
import { LevelLadder } from "@/components/game/pack-opening/level-ladder"
import { MuteButton } from "@/components/game/pack-opening/mute-button"
import { type PackRun, RunBar } from "@/components/game/pack-opening/run-bar"
import type { EnrichedPulledCard } from "@/components/game/pack-opening/use-pack-opening"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import type { PackArt } from "@/lib/api/db/api.pack"
import { RARITIES } from "@/lib/const/const.rarity"
import { useGameSound } from "@/lib/hook/use-game-sound"
import type { SoundId } from "@/lib/sound/sound-manager"
import { cn } from "@/lib/utils"
import { Canvas } from "@react-three/fiber"
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import { type PointerEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"

/** Pixels: a shorter drag only tilts the deck. */
const SWIPED = 120
/** Pixels: the pull up that skips shows itself from the first on, and counts from the second. */
const PULL = [ 30, 210 ]
/** What a card can do, above and below it. */
const HINT = "absolute inset-x-0 text-center text-[0.8125rem]/4.5 text-stone-400"
/** Milliseconds between the cards that fly up when the rest is skipped. */
const SKIP_EVERY = 120
/** The strip has to be torn this far, or it closes again. */
const TORN_AT = 0.8
/** How much of the pack the finger crosses to tear all of it, so that it can start anywhere. */
const SWIPE = 0.6
/** How far the deck tilts to show the borders of the cards behind. */
const MAX_TILT = 0.55
/** Where the pill and the line at the bottom are, without and with the buttons of a run under them. */
const ABOVE_BAR = [ "bottom-[calc(16px+var(--safe-bottom,0px))]", "bottom-[calc(80px+var(--safe-bottom,0px))]" ]
const REST: Hand = { isDown: false, turnX: 0, turnY: 0, peel: 0, dir: 1, isTorn: false, current: 0, exits: [] }
const SLOW_TEAR_MS = 30_000
const FAST_TEAR_MS = 500
/** What cannot be shown by then is opened without 3D. */
const PATIENCE_MS = 15_000
/** The flat pack stays under it until it has faded in. */
const FADE_MS = 450

export interface PackOpening3DProps {
  pack:        PackArt
  /** Must stay the same array while the pack is being opened. */
  cards:       EnrichedPulledCard[]
  /** The cards of the pack after this one, to have them ready. */
  nextCards?:  EnrichedPulledCard[]
  /** Set while more than one pack is being opened. */
  run?:        PackRun
  /** Pixels: how wide the flat pack is that it fades in over. */
  startWidth?: number
  /** It covers the screen from now on. */
  onShown?:    () => void
  /** It does not work here, and nothing was shown yet. */
  onFail:      (reason: unknown) => void
  /** All cards were seen or skipped. */
  onDone:      () => void
}

/** Tearing a pack open and looking at its cards one by one, as models made in Blender. Waits unseen until it can start. */
export function PackOpening3D({ pack, cards, nextCards, run, startWidth, onShown, onFail, onDone }: PackOpening3DProps) {
  const isStill = !!useReducedMotion()
  const [ textures, setTextures ] = useState<Textures | null>(null)
  const [ isReady, setIsReady ] = useState(false)
  const [ phase, setPhase ] = useState<"sealed" | "torn" | "cards">("sealed")
  const [ current, setCurrent ] = useState(0)
  const [ isSkipping, setIsSkipping ] = useState(false)
  /** How far the pull up has come, 0 to 1. */
  const lifted = useMotionValue(0)
  const pullShown = useTransform(lifted, [ 0, 0.12 ], [ 0, 1 ])
  const hintShown = useTransform(lifted, [ 0, 0.12 ], [ 1, 0 ])
  const [ isPulled, setIsPulled ] = useState(false)
  /** The last card that made its entrance. */
  const [ landed, setLanded ] = useState(-1)
  const [ screen, setScreen ] = useState({ width: 0, perspective: 0 })
  const covers = useRef<(HTMLElement | null)[]>([])
  const { play, preload, startScrub, scrub, stopScrub } = useGameSound()
  const tearSound = useRef<string | null>(null)
  const rarities = useMemo(() => cards.map(({ rarity }) => rarity), [ cards ])
  const best = useMemo(() => rarities.reduce((most, rarity) => RARITIES.indexOf(rarity) > RARITIES.indexOf(most) ? rarity : most), [ rarities ])
  const hand = useRef<Hand>({ ...REST, exits: [] })
  const drag = useRef<{ x: number, y: number, at: number, startX: number, startY: number, canTear: boolean, moved: boolean } | null>(null)
  const { unlock } = useChallenges()
  const events = useRef({ onShown, onFail, onDone })

  events.current = { onShown, onFail, onDone }

  const isAlive = useRef(false)
  // The canvas keeps the handler it was created with
  const isReadyRef = useRef(false)

  isReadyRef.current = isReady

  const handleReady = useCallback(() => setIsReady(true), [])

  useEffect(() => {
    isAlive.current = true

    return () => void (isAlive.current = false)
  }, [])

  useEffect(() => {
    let isGone = false
    let mine: Textures | undefined

    preload("tear-drag")
    loadTextures(pack, cards)
      .then((loaded) => {
        if (isGone) return dispose(loaded, cards)

        mine = loaded
        setTextures(loaded)
      })
      .catch((error) => {
        if (isGone) return

        events.current.onFail(error)
      })

    return () => {
      isGone = true
      if (mine) dispose(mine, cards)
    }
  }, [ pack, cards, preload ])
  useEffect(() => {
    if (!isReady) {
      const timer = setTimeout(() => events.current.onFail(textures ? "The scene took too long" : "The pictures took too long"), PATIENCE_MS)

      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => {
      // The page under it cannot be seen, but the phone would still draw it
      document.documentElement.dataset.covered = ""
      events.current.onShown?.()
    }, FADE_MS)

    if (nextCards) prepare(pack, nextCards)

    return () => {
      clearTimeout(timer)
      delete document.documentElement.dataset.covered
    }
  }, [ isReady, pack, nextCards, textures ])
  useEffect(() => {
    const measure = () => setScreen(coverSize(window.innerWidth, window.innerHeight))

    measure()
    window.addEventListener("resize", measure)

    return () => window.removeEventListener("resize", measure)
  }, [])

  // The rest flies up one after the other, and the results follow
  useEffect(() => {
    if (!isSkipping) return

    const isLast = current === cards.length - 1
    const timer = setTimeout(() => {
      if (isLast) {
        events.current.onDone()

        return
      }

      play("card-skip")
      hand.current.exits[current] = 0
      hand.current.current = current + 1
      setCurrent(current + 1)
    }, SKIP_EVERY)

    return () => clearTimeout(timer)
  }, [ isSkipping, current, cards, play ])

  const skipPack = () => {
    if (phase === "cards") setIsSkipping(true)
    else onDone()
  }
  const tear = () => {
    Object.assign(hand.current, { isTorn: true, isDown: false, turnX: 0, turnY: 0 })
    setPhase("torn")
    play("pack-tear")
    setTimeout(() => play("pack-slide"), 250)
  }
  const next = (to: 1 | -1 = -1) => {
    if (landed < current) {
      Object.assign(hand.current, { turnX: 0, turnY: 0 })

      return
    }
    if (current === cards.length - 1) return onDone()

    play("card-swipe")

    hand.current.exits[current] = to
    Object.assign(hand.current, { current: current + 1, turnX: 0, turnY: 0 })
    setCurrent(current + 1)
    setTimeout(() => play("card-appear"), 90)
  }
  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    // A rare card finishes its entrance before it can be touched
    if (!isReady || phase === "torn" || isSkipping || (phase === "cards" && landed < current && landsAfter(rarities[current]) > 0.5)) return

    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, at: event.timeStamp, canTear: phase === "sealed", moved: false }
    hand.current.isDown = true

    if (phase === "sealed") tearSound.current = startScrub("tear-drag", { volume: 0.4 })
  }
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current

    if (!from) return
    const byX = event.clientX - from.x
    const byY = event.clientY - from.y
    const { height, width } = event.currentTarget.getBoundingClientRect()

    if (Math.hypot(event.clientX - from.startX, event.clientY - from.startY) > 7) from.moved = true

    if (from.canTear) {
      const total = (event.clientX - from.startX) / height * visibleHeight(width, height) * (isStill ? 1 : ZOOM)

      if (hand.current.peel < 0.02) hand.current.dir = total > 0 ? 1 : -1

      hand.current.peel = clampPeel(Math.abs(total) / SWIPE)

      if (tearSound.current) scrub(tearSound.current, hand.current.peel, { volume: 0.2 + hand.current.peel * 0.5 })

      // It leans along, but only the cards turn
      hand.current.turnY = Math.max(-0.3, Math.min(0.3, total * 0.4))
      hand.current.turnX = Math.max(-0.2, Math.min(0.2, (event.clientY - from.startY) * 0.0015))
    }
    else {
      hand.current.turnY = Math.max(-MAX_TILT, Math.min(MAX_TILT, hand.current.turnY + byX * 0.006))
      hand.current.turnX = Math.max(-0.25, Math.min(0.25, hand.current.turnX + byY * 0.004))
    }

    if (phase === "cards" && current < cards.length - 1) {
      const up = from.startY - event.clientY
      const isUp = up > 1.5 * Math.abs(event.clientX - from.startX)
      const far = isUp ? Math.max(0, Math.min(1, (up - PULL[0]) / (PULL[1] - PULL[0]))) : 0

      lifted.set(far)
      setIsPulled(far === 1)
    }

    from.x = event.clientX
    from.y = event.clientY
  }
  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current

    if (!from) return

    drag.current = null
    hand.current.isDown = false

    if (from.canTear) {
      if (tearSound.current) stopScrub(tearSound.current)

      tearSound.current = null

      if (hand.current.peel >= TORN_AT) {
        const took = event.timeStamp - from.at

        if (took > SLOW_TEAR_MS) unlock("slow_tear")
        if (took < FAST_TEAR_MS) unlock("fast_tear")

        return tear()
      }

      Object.assign(hand.current, { peel: 0, turnX: 0, turnY: 0 })

      return
    }
    const across = event.clientX - from.startX
    const time = event.timeStamp - from.at
    const far = lifted.get()

    if (far > 0) {
      animate(lifted, 0, { duration: 0.2 })
      setIsPulled(false)
      Object.assign(hand.current, { turnX: 0, turnY: 0 })

      // Only when it is still all the way up as the finger lets go
      if (far === 1 && event.type === "pointerup") setIsSkipping(true)

      return
    }

    if (Math.abs(across) > SWIPED || (Math.abs(across) > 45 && time < 250)) return next(across > 0 ? 1 : -1)
    if (!from.moved && time < 400) return next()

    Object.assign(hand.current, { turnX: 0, turnY: 0 })
  }
  const handleLost = () => {
    // Closing the canvas gives up its context too
    if (!isAlive.current) return
    if (isReadyRef.current) events.current.onDone()
    else events.current.onFail("The canvas was lost")
  }
  const { event, level_up: levelUp, coins_gained: coins, is_new: isNew } = cards[current]
  const box = { width: screen.width, height: screen.width * 1.5, marginLeft: -screen.width / 2, marginTop: -screen.width * 0.75 }

  return (
    <div className={cn("visible fixed inset-0 z-[96] touch-none select-none overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#1b1526,#000_70%)] transition-opacity duration-[450ms] ease-in-out", !isReady && "pointer-events-none opacity-0")}>
      {/* What flies out of an event card. The canvas over it hides where the pieces start */}
      {event && !isSkipping && landed >= current && (
        <motion.div animate={{ opacity: 1 }} className={"pointer-events-none absolute left-1/2 top-1/2"} initial={{ opacity: 0 }} key={current} style={{ ...box, containerType: "inline-size" }}>
          <EventParticles event={event} />
        </motion.div>
      )}

      <div className={"absolute inset-0 cursor-grab active:cursor-grabbing"} onPointerCancel={handleUp} onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp}>
        {textures && (
          <Canvas
            flat
            camera={{ fov: 28, near: 0.1, far: 40, position: [ 0, 0, 7 ] }}
            dpr={sharpness()}
            onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", handleLost)}
          >
            <Sharpness isReady={isReady} />
            <Release />

            <Suspense fallback={null}>
              <Stage
                best={best}
                cards={rarities}
                covers={covers}
                hand={hand}
                isStill={isStill}
                startWidth={startWidth}
                textures={textures}
                onLand={setLanded}
                onOut={() => setPhase("cards")}
                onReady={handleReady}
                onReveal={(card) => !isSkipping && play(`reveal-${rarities[card]}` as SoundId)}
              />
            </Suspense>
          </Canvas>
        )}
      </div>

      {/* What the game shows on a card, over the model and turned with it */}
      {phase === "cards" && (
        <div className={"pointer-events-none absolute inset-0 overflow-hidden"}>
          <div className={"absolute inset-0"} style={{ perspective: screen.perspective }}>
            {cards.map((card, i) => (i === current || i === current - 1) && (
              <div className={"absolute left-1/2 top-1/2 opacity-0 [backface-visibility:hidden]"} key={i} ref={(node) => { covers.current[i] = node }} style={box}>
                <CardCover card={card} hasLanded={landed >= i} />
              </div>
            ))}
          </div>

          {landed >= current && !isSkipping && (
            <div className={"absolute left-1/2 top-1/2"} style={box}>
              <LevelLadder
                isFast
                delay={CLIMBS_AFTER}
                from={levelUp?.old_level ?? (coins ? MAX_CARD_LEVEL : isNew ? 0 : 1)}
                key={current}
                to={levelUp?.new_level ?? (coins ? MAX_CARD_LEVEL : 1)}
              />

              <motion.div style={{ opacity: hintShown }}>
                {current < cards.length - 1 && <p className={cn(HINT, "bottom-[calc(100%+20px)]")}>↑ Pull up to skip</p>}
                <p className={cn(HINT, "top-[calc(100%+28px)]")}>← Swipe or tap to continue →</p>
              </motion.div>
            </div>
          )}
        </div>
      )}

      <MuteButton />
      <div className={"pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-black to-transparent"} />

      <motion.div className={cn("pointer-events-none absolute inset-x-0 flex justify-center", ABOVE_BAR[run ? 1 : 0])} style={{ opacity: pullShown }}>
        <div className={"glass-island relative flex h-11 w-52 items-center justify-center overflow-hidden rounded-full"}>
          <motion.span className={cn("absolute inset-0 origin-left transition-colors", isPulled ? "bg-white" : "bg-white/25")} style={{ scaleX: lifted }} />
          <span className={cn("relative text-[0.9375rem]/5 font-semibold transition-colors", isPulled ? "text-stone-950" : "text-stone-50")}>{isPulled ? "Let go to skip" : "Pull up to skip"}</span>
        </div>
      </motion.div>

      {phase === "sealed" && isReady && <p className={cn("pointer-events-none absolute inset-x-0 py-3 text-center text-[0.9375rem]/5 text-stone-300", ABOVE_BAR[run ? 1 : 0])}>Swipe to open</p>}
      {run && <RunBar run={run} onSkipPack={isSkipping ? undefined : skipPack} />}
      {phase === "sealed" && <button className={"sr-only"} type={"button"} onClick={tear}>Open the pack</button>}
      {phase === "cards" && <button className={"sr-only"} type={"button"} onClick={() => next()}>Next card</button>}
    </div>
  )
}
