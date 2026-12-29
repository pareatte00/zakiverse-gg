/* eslint-disable @next/next/no-img-element */
"use client"

import { PackMarks } from "@/components/game/pack-marks"
import type { Rarity } from "@/components/game/game-card"
import type { PackArt } from "@/lib/api/db/api.pack"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { cn } from "@/lib/utils"
import { useInView, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { type CSSProperties, memo, type PointerEvent, useCallback, useEffect, useRef, useState } from "react"

const HOLO_BG = "linear-gradient(135deg, #c4b5fd40, #f9a8d440, #a5f3fc40, #ddd6fe40, #fbcfe840, #99f6e440, #c4b5fd40)"
const IRIDESCENT_BG = "linear-gradient(90deg, #c4b5fd, #f9a8d4, #a5f3fc, #ddd6fe, #fbcfe8, #99f6e4, #c4b5fd)"
const TEAR_PARTICLE_STYLE: Record<Rarity, { background: string, boxShadow: string }> = {
  common:    { background: "linear-gradient(90deg, #e2e8f0, #f1f5f9, #fff, #f1f5f9, #e2e8f0)", boxShadow: "0 0 1cqw 0.3cqw rgba(200,210,220,0.5)" },
  rare:      { background: "linear-gradient(90deg, #c4b5fd, #93c5fd, #60a5fa, #93c5fd, #c4b5fd)", boxShadow: "0 0 1cqw 0.4cqw rgba(96,165,250,0.7)" },
  epic:      { background: "linear-gradient(90deg, #ddd6fe, #c084fc, #a855f7, #c084fc, #ddd6fe)", boxShadow: "0 0 1.2cqw 0.4cqw rgba(168,85,247,0.65)" },
  legendary: { background: "linear-gradient(90deg, #fef3c7, #fbbf24, #f59e0b, #fbbf24, #fef3c7)", boxShadow: "0 0 1.2cqw 0.5cqw rgba(251,191,36,0.6)" },
  prismatic: { background: IRIDESCENT_BG, boxShadow: "0 0 1.5cqw 0.5cqw rgba(165,243,252,0.8)" },
}
const TEAR_PARTICLES = [
  { tx: "-12cqw", ty: "-16cqw", size: "2cqw", delay: "0s", x: "15%" },
  { tx: "15cqw", ty: "-22cqw", size: "1.5cqw", delay: "0.04s", x: "35%" },
  { tx: "-6cqw", ty: "-26cqw", size: "1.8cqw", delay: "0.08s", x: "55%" },
  { tx: "25cqw", ty: "-12cqw", size: "1.2cqw", delay: "0.02s", x: "75%" },
  { tx: "4cqw", ty: "-30cqw", size: "2cqw", delay: "0.1s", x: "25%" },
  { tx: "-18cqw", ty: "-18cqw", size: "1.3cqw", delay: "0.06s", x: "85%" },
  { tx: "10cqw", ty: "-20cqw", size: "1.6cqw", delay: "0.03s", x: "45%" },
  { tx: "-8cqw", ty: "-14cqw", size: "1.4cqw", delay: "0.07s", x: "65%" },
]
const HINT_PARTICLE_INDEX = 5
// The folds, the shape and nine lights are rendered in Blender (design/pack-3d/source/foil.py), all of
// them as big as the whole pack. The torn seal and the rest are cut apart, so each shows its own part.
const FOIL_HEIGHT = 191.6
const SEAL_HEIGHT = 18.5
const BODY_TOP = 18
const LIGHTS = [ 0, 1, 2, 3, 4, 5, 6, 7, 8 ]
const MIDDLE_LIGHT = 4

/** Cuts a part of the pack to the foil's shape. top is where the part starts, in cqw. */
function foilShape(top: number): CSSProperties {
  const mask = `url(/foil/shape.webp) 0 ${-top}cqw / 100cqw ${FOIL_HEIGHT}cqw no-repeat`

  return { mask, WebkitMask: mask }
}

const KEYFRAMES = `
@keyframes pc-idle-shimmer {
  0%   { transform: translateX(-120%) rotate(12deg); }
  100% { transform: translateX(220%) rotate(12deg); }
}
@keyframes pc-iridescent {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
@keyframes pc-glow-pulse {
  0%, 100% { opacity: 0.5; }
  50%      { opacity: 1; }
}
@keyframes pc-blow-away {
  0%   { transform: perspective(80cqw) rotateX(0) translateY(0) scale(1); opacity: 1; filter: brightness(1) blur(0px); }
  20%  { transform: perspective(80cqw) rotateX(-8deg) translateY(-5%) scale(1.05); filter: brightness(1.5) blur(0px); }
  60%  { transform: perspective(80cqw) rotateX(-25deg) translateY(-40%) scale(0.85); opacity: 0.5; filter: brightness(2) blur(1cqw); }
  100% { transform: perspective(80cqw) rotateX(-45deg) translateY(-150%) scale(0.4); opacity: 0; filter: brightness(3) blur(3cqw); }
}
@keyframes pc-tear-flash {
  0%   { opacity: 1; transform: scale(1); }
  50%  { opacity: 0.8; }
  100% { opacity: 0; transform: scale(1.2); }
}
@keyframes pc-particle {
  0%   { transform: translate(0, 0) scale(1); opacity: 1; }
  100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
}
`
const SLOW_TEAR_MS = 30_000
const FAST_TEAR_MS = 500
/** How far to one side the finger must be for the pack to count as turned, 0 to 1. */
const TURNED = 0.5

interface PackCardProps {
  highestRarity?:  Rarity | null
  isTearing?:      boolean
  onClick?:        () => void
  onTearComplete?: () => void
  pack:            PackArt
  /** Sways slowly and follows the finger. Off, the pack stands still. */
  tiltEnabled?:    boolean
}

type OnLight = (index: number, node: HTMLImageElement | null) => (() => void) | undefined

/** The colours of the foil flowing by, over all of its parent. It slides a wide strip: moving the background instead makes the browser paint every frame. */
function Shine({ isMoving = true, seconds }: { isMoving?: boolean, seconds: number }) {
  return (
    <div
      className={"absolute inset-y-0 left-0 w-[400%]"}
      style={{ background: IRIDESCENT_BG, backgroundSize: "50% 100%", animation: isMoving ? `pc-iridescent ${seconds}s linear infinite` : undefined }}
    />
  )
}

/** The folds and lights over one part of the pack. */
function Foil({ top, onLight }: { top: number, onLight: OnLight }) {
  return (
    <div className={"pointer-events-none absolute left-0 w-full"} style={{ top: `${-top}cqw`, height: `${FOIL_HEIGHT}cqw` }}>
      <img alt={""} className={"absolute inset-0 h-full w-full mix-blend-multiply"} draggable={false} src={"/foil/shade.webp"} />

      {LIGHTS.map((i) => (
        <img
          alt={""}
          className={"absolute inset-0 h-full w-full mix-blend-screen"}
          draggable={false}
          key={i}
          ref={(node) => onLight(i, node)}
          src={`/foil/light-${i}.webp`}
          style={{ visibility: i === MIDDLE_LIGHT ? undefined : "hidden" }}
        />
      ))}
    </div>
  )
}

/* ── Barcode generator from UUID ── */
function UuidBarcode({ uuid }: { uuid: string }) {
  const hex = uuid.replace(/-/g, "")
  const bars: { w: string, gap: string }[] = []

  for (let i = 0; i < hex.length; i++) {
    const val = parseInt(hex[i], 16)

    bars.push({ w: val > 8 ? "1.2cqw" : "0.8cqw", gap: val % 3 === 0 ? "0.8cqw" : "0.4cqw" })
  }

  return (
    <div className={"flex items-end"} style={{ height: "5.4cqw", gap: 0 }}>
      {bars.map((b, i) => (
        <div
          className={"bg-white/40"}
          key={i}
          style={{ width: b.w, height: "5.4cqw", marginRight: b.gap }}
        />
      ))}
    </div>
  )
}

/* ── Seal Content (shared between torn halves) ── */

function SealContent({ isMoving, onLight }: { isMoving: boolean, onLight: OnLight }) {
  return (
    <div
      className={"absolute inset-0 isolate flex items-center justify-center overflow-hidden"}
      style={{
        ...foilShape(0),
        background: "linear-gradient(180deg, #e8e8ec 0%, #d0d0d8 20%, #b8b8c4 60%, #a0a0b0 70%, #8888a0 80%, #707088 85%, #585870 90%, #404058 95%, #303048 100%)",
      }}
    >
      {/* Embossed dot texture — masked out around hang hole */}
      <div
        className={"pointer-events-none absolute inset-0"}
        style={{
          backgroundImage:  "radial-gradient(circle, rgba(0,0,0,0.25) 0.4cqw, rgba(255,255,255,0.06) 0.4cqw, rgba(255,255,255,0.06) 0.7cqw, transparent 0.7cqw)",
          backgroundSize:   "1.7cqw 1.7cqw",
          backgroundRepeat: "repeat",
          mask:             "radial-gradient(circle 5cqw at 50% 50%, transparent 95%, black 100%)",
          WebkitMask:       "radial-gradient(circle 5cqw at 50% 50%, transparent 95%, black 100%)",
        }}
      />

      {/* Iridescent overlay — masked out around hang hole */}
      <div
        className={"pointer-events-none absolute inset-0 overflow-hidden"}
        style={{
          mixBlendMode: "overlay",
          opacity:      0.5,
          mask:         "radial-gradient(circle 5cqw at 50% 50%, transparent 95%, black 100%)",
          WebkitMask:   "radial-gradient(circle 5cqw at 50% 50%, transparent 95%, black 100%)",
        }}
      >
        <Shine isMoving={isMoving} seconds={4} />
      </div>

      {/* Hang hole */}
      <div
        className={"rounded-full"}
        style={{
          width:      "7.7cqw",
          height:     "7.7cqw",
          background: "radial-gradient(circle, #1a1a1a 40%, #2a2a2a 60%, #3a3a3a 100%)",
          boxShadow:  "inset 0 0.35cqw 1cqw rgba(0,0,0,0.8), 0 0.35cqw 0 rgba(255,255,255,0.15)",
        }}
      />

      <Foil top={0} onLight={onLight} />
    </div>
  )
}

/* ── Sealed Top Edge with Tear Support ── */

type TearDirection = "left" | "right"

interface SealedTopEdgeProps {
  blowAway:       boolean
  highestRarity?: Rarity | null
  /** Its colours flow. Off while nobody can see it. */
  isMoving:       boolean
  onLight:        OnLight
  showTear:       boolean
  tearDirection:  TearDirection
  tearProgress:   number
}

function SealedTopEdge({ blowAway, highestRarity, isMoving, onLight, showTear, tearDirection, tearProgress }: SealedTopEdgeProps) {
  const isLeft = tearDirection === "left"
  const beamX = isLeft ? (1 - tearProgress) * 100 : tearProgress * 100

  return (
    <div className={"relative z-10"} style={{ height: `${SEAL_HEIGHT}cqw` }}>
      <div className={"absolute inset-0 bg-stone-950"} style={foilShape(0)} />

      {/* Iridescent light behind seal — visible where seal is torn away */}
      {(showTear || blowAway) && (
        <div
          className={"pointer-events-none absolute inset-0 overflow-hidden"}
          style={{ ...foilShape(0), opacity: blowAway ? 1 : Math.min(0.8, tearProgress * 2) }}
        >
          <Shine seconds={3} />
        </div>
      )}

      {/* Seal — clipped to show only un-torn right portion */}
      <div
        className={"absolute inset-0 overflow-hidden"}
        style={{
          clipPath: showTear || tearProgress > 0
            ? isLeft
              ? `inset(0 ${tearProgress * 100}% 0 0)`
              : `inset(0 0 0 ${tearProgress * 100}%)`
            : undefined,
          animation:       blowAway ? "pc-blow-away 0.8s ease-in forwards" : undefined,
          transformOrigin: blowAway ? "bottom center" : undefined,
          transition:      !blowAway && !showTear ? "clip-path 0.3s ease-out" : undefined,
        }}
      >
        <SealContent isMoving={isMoving} onLight={onLight} />
      </div>

      {/* Iridescent line at seal–artwork boundary */}
      {!blowAway && (
        <div
          className={"pointer-events-none absolute inset-x-0 z-20"}
          style={{ ...foilShape(SEAL_HEIGHT - 5), bottom: "-5cqw", height: "10cqw" }}
        >
          {/* Core iridescent line */}
          <div
            className={"absolute inset-x-0 overflow-hidden"}
            style={{
              top:       "50%",
              height:    "1.2cqw",
              transform: "translateY(-50%)",
              opacity:   showTear ? Math.min(1, tearProgress * 2.5) : 0.5,
            }}
          >
            <Shine isMoving={isMoving} seconds={2} />
          </div>

          {/* Wider soft glow */}
          <div
            className={"absolute"}
            style={{
              inset:      0,
              background: `linear-gradient(180deg,
                transparent 0%,
                rgba(196,181,253,0.2) 25%,
                rgba(249,168,212,0.4) 40%,
                rgba(255,255,255,0.7) 50%,
                rgba(165,243,252,0.4) 60%,
                rgba(153,246,228,0.2) 75%,
                transparent 100%)`,
              opacity: showTear ? Math.min(1, tearProgress * 2) : 0.3,
              filter:  "blur(1.2cqw)",
            }}
          />

          {/* Bright spot following finger */}
          {showTear && (
            <div
              className={"absolute"}
              style={{
                top:        "50%",
                left:       `${beamX}%`,
                width:      "20cqw",
                height:     "100%",
                transform:  "translate(-50%, -50%)",
                background: "radial-gradient(ellipse at center, rgba(255,255,255,0.9) 0%, rgba(165,243,252,0.5) 40%, transparent 70%)",
                filter:     "blur(0.5cqw)",
              }}
            />
          )}
        </div>
      )}

      {/* Flash + particles on tear complete */}
      {blowAway && (
        <>
          <div
            className={"pointer-events-none absolute inset-0 z-30"}
            style={{
              ...foilShape(0),
              background: "radial-gradient(ellipse at center, rgba(255,255,255,0.95) 0%, rgba(165,243,252,0.4) 50%, transparent 80%)",
              animation:  "pc-tear-flash 0.6s ease-out forwards",
            }}
          />

          {TEAR_PARTICLES.map((p, i) => {
            const isHint = i === HINT_PARTICLE_INDEX
            const rarity = highestRarity ?? "common"
            const isPrismaticHint = isHint && rarity === "prismatic"
            const style = isHint
              ? TEAR_PARTICLE_STYLE[rarity]
              : { background: IRIDESCENT_BG, boxShadow: "0 0 1cqw 0.3cqw rgba(165,243,252,0.6)" }

            return (
              <div
                className={"pointer-events-none absolute z-30 rounded-full"}
                key={i}
                style={{
                  "--tx":            isPrismaticHint ? "0cqw" : p.tx,
                  "--ty":            isPrismaticHint ? "-40cqw" : p.ty,
                  left:              isPrismaticHint ? "50%" : p.x,
                  bottom:            0,
                  width:             isPrismaticHint ? "3cqw" : p.size,
                  height:            isPrismaticHint ? "3cqw" : p.size,
                  background:        style.background,
                  backgroundSize:    "200% 100%",
                  boxShadow:         style.boxShadow,
                  animation:         `pc-particle ${isPrismaticHint ? "0.7s" : "0.5s"} ${p.delay} ease-out forwards`,
                  animationFillMode: "both",
                } as CSSProperties}
              />
            )
          })}
        </>
      )}
    </div>
  )
}

/** Memo, so a swipe through the shelf only draws the two packs that change. */
export const PackCard = memo(function PackCard({ highestRarity, isTearing = false, onClick, onTearComplete, pack, tiltEnabled = true }: PackCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const lightsRef = useRef<Record<number, Set<HTMLImageElement>>>({})
  const pointerRef = useRef<{ x: number, y: number } | null>(null)
  const inView = useInView(cardRef)
  const still = useReducedMotion()
  const showLight = useCallback((at: number) => {
    for (const i of LIGHTS) {
      const near = Math.max(0, 1 - Math.abs(at - i))

      lightsRef.current[i]?.forEach((light) => {
        light.style.visibility = near > 0 ? "" : "hidden"
        light.style.opacity = String(near)
      })
    }
  }, [])
  // The seal and the body have their own pictures of the same light.
  const handleLight = useCallback((index: number, node: HTMLImageElement | null) => {
    const nodes = lightsRef.current[index] ??= new Set()

    if (!node) return

    nodes.add(node)

    return () => void nodes.delete(node)
  }, [])
  // ── Tear state (managed here so full card is draggable) ──
  const [ tearProgress, setTearProgress ] = useState(0)
  const [ tearDragging, setTearDragging ] = useState(false)
  const [ tearDirection, setTearDirection ] = useState<TearDirection>("right")
  const [ blowAway, setBlowAway ] = useState(false)
  const tearStartXRef = useRef(0)
  const tearStartAtRef = useRef(0)
  /** The side the finger was on last, to notice when the pack is turned the other way. */
  const sideRef = useRef(0)
  const { countTo, unlock } = useChallenges()
  const { play, preload, startScrub, scrub, stopScrub } = useGameSound()
  const tearSoundRef = useRef<string | null>(null)

  // Preload audio file for tear sound when tearing mode activates
  useEffect(() => {
    if (isTearing) preload("tear-drag")
  }, [ isTearing, preload ])

  const handleTearDown = useCallback((e: PointerEvent) => {
    if (!isTearing || blowAway) return

    tearStartXRef.current = e.clientX
    tearStartAtRef.current = performance.now()
    setTearDragging(true)
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)

    // Prepare scrub session
    tearSoundRef.current = startScrub("tear-drag", { volume: 0.4 })
  }, [ isTearing, blowAway, startScrub ])
  const handleTearMove = useCallback((e: PointerEvent) => {
    if (!tearDragging || !cardRef.current) return

    const rect = cardRef.current.getBoundingClientRect()
    const delta = e.clientX - tearStartXRef.current
    const absDelta = Math.abs(delta)
    const progress = Math.max(0, Math.min(1, (absDelta / rect.width) * 2.5))

    setTearDirection(delta < 0 ? "left" : "right")
    setTearProgress(progress)

    // Scrub audio position to match tear progress
    if (tearSoundRef.current) {
      scrub(tearSoundRef.current, progress, { volume: 0.2 + progress * 0.5 })
    }
  }, [ tearDragging, scrub ])
  const handleTearUp = useCallback(() => {
    if (!tearDragging) return

    // Stop scrub
    if (tearSoundRef.current) {
      stopScrub(tearSoundRef.current)
      tearSoundRef.current = null
    }

    if (tearProgress >= 0.85) {
      const took = performance.now() - tearStartAtRef.current

      if (took > SLOW_TEAR_MS) unlock("slow_tear")
      if (took < FAST_TEAR_MS) unlock("fast_tear")

      setBlowAway(true)
      play("pack-tear")
      setTimeout(() => onTearComplete?.(), 600)
    }
    else {
      setTearProgress(0)
    }

    setTearDragging(false)
  }, [ tearDragging, tearProgress, onTearComplete, play, stopScrub, unlock ])

  useEffect(() => {
    if (!isTearing) {
      setTearProgress(0)
      setTearDragging(false)
      setBlowAway(false)
    }
  }, [ isTearing ])

  useEffect(() => {
    const card = cardRef.current
    if (!card || !tiltEnabled || !inView) return

    let frame = 0
    let x = 0
    let y = 0

    const draw = (time: number) => {
      const sway = time / 1000 * 0.9
      const to = pointerRef.current ?? { x: still ? 0 : Math.sin(sway) * 0.5, y: still ? 0 : Math.cos(sway * 0.7) * 0.25 }

      x += (to.x - x) * 0.12
      y += (to.y - y) * 0.12
      card.style.transform = `perspective(245cqw) rotateX(${-y * 9}deg) rotateY(${x * 16}deg)`
      showLight(MIDDLE_LIGHT + x * MIDDLE_LIGHT)
      frame = requestAnimationFrame(draw)
    }

    card.style.transition = ""
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      pointerRef.current = null
      card.style.transition = "transform 0.4s ease-out"
      card.style.transform = "perspective(245cqw)"
      showLight(MIDDLE_LIGHT)
    }
  }, [ inView, showLight, still, tiltEnabled ])

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (isTearing) handleTearMove(e)
    if (!tiltEnabled) return

    const box = e.currentTarget.getBoundingClientRect()

    pointerRef.current = {
      x: Math.max(-1, Math.min(1, (e.clientX - box.left) / box.width * 2 - 1)),
      y: Math.max(-1, Math.min(1, (e.clientY - box.top) / box.height * 2 - 1)),
    }

    const side = pointerRef.current.x > TURNED ? 1 : pointerRef.current.x < -TURNED ? -1 : 0

    if (side && sideRef.current && side !== sideRef.current) countTo("inspector", 10)
    if (side) sideRef.current = side
  }

  function handlePointerEnd() {
    pointerRef.current = null
    if (isTearing) handleTearUp()
  }

  return (
    <div className={cn("relative mx-auto w-full select-none", onClick && "cursor-pointer")} style={{ containerType: "inline-size" }} onClick={onClick}>
      <style href={"pack-card"} precedence={"default"}>{KEYFRAMES}</style>

      {/* Tear hint — above the card */}
      {isTearing && tearProgress === 0 && !blowAway && (
        <div
          className={"pointer-events-none absolute inset-x-0 z-20 flex justify-center"}
          style={{ top: "-8cqw", animation: "pc-glow-pulse 2s ease-in-out infinite" }}
        >
          <span
            className={"font-bold uppercase tracking-wider text-white/60 drop-shadow-lg"}
            style={{ fontSize: "3.5cqw" }}
          >
            ← Tear to open →
          </span>
        </div>
      )}

      <div
        className={"relative"}
        ref={cardRef}
        style={{ touchAction: isTearing ? "none" : undefined }}
        onPointerCancel={handlePointerEnd}
        onPointerDown={isTearing ? handleTearDown : undefined}
        onPointerLeave={(e) => e.pointerType === "mouse" && !tearDragging && handlePointerEnd()}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => (isTearing || e.pointerType !== "mouse") && handlePointerEnd()}
      >
        {/* ── Front face ── */}
        <div className={"relative"}>

          {/* Sealed top edge with hang hole + tear support */}
          <SealedTopEdge blowAway={blowAway} highestRarity={highestRarity} isMoving={inView} showTear={tearProgress > 0.02} tearDirection={tearDirection} tearProgress={tearProgress} onLight={handleLight} />

          {/* Main wrapper area — negative margin tucks under seal to prevent gap during tilt */}
          <div className={"relative isolate overflow-hidden"} style={{ ...foilShape(BODY_TOP), marginTop: "-0.5cqw" }}>
            <div className={"relative overflow-hidden"} style={{ height: "169cqw" }}>
              {/* Pack image */}
              <img
                alt={pack.name}
                className={"pointer-events-none absolute inset-0 h-full w-full object-cover"}
                draggable={false}
                src={pack.image}
              />

              {/* Wrapper edge shadows */}
              <div
                className={"pointer-events-none absolute inset-0"}
                style={{
                  boxShadow: "inset 2.3cqw 0 4.6cqw rgba(0,0,0,0.3), inset -2.3cqw 0 4.6cqw rgba(0,0,0,0.3)",
                }}
              />

              {/* ── Overlay labels (like real booster pack) ── */}

              {/* Dark gradient at top */}
              <div
                className={"absolute inset-x-0 top-0"}
                style={{
                  height:     "30.8cqw",
                  background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.25) 40%, transparent 100%)",
                }}
              />

              {/* Dark gradient at bottom */}
              <div
                className={"absolute inset-x-0 bottom-0"}
                style={{
                  height:     "34cqw",
                  background: "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 55%, transparent 100%)",
                }}
              />

              <PackMarks code={pack.code} each={pack.cards_per_pull} total={pack.total_cards} />

              <div className={"absolute z-10"} style={{ bottom: "11cqw", right: "4.6cqw" }}>
                <Image
                  alt={""}
                  draggable={false}
                  height={40}
                  src={"/logo.svg"}
                  style={{ width: "13cqw", height: "13cqw", filter: "drop-shadow(0 0.7cqw 1.4cqw rgba(0,0,0,0.6))" }}
                  width={40}
                />
              </div>

              {/* Barcode + fine print row */}
              <div
                className={"absolute inset-x-0 z-10 flex items-end justify-between"}
                style={{ bottom: "1.5cqw", padding: "0 4.6cqw 1.5cqw" }}
              >
                <UuidBarcode uuid={pack.id} />

                <span
                  className={"font-medium uppercase tracking-wider text-white/30"}
                  style={{
                    fontSize:   "3cqw",
                    textShadow: "0 0.35cqw 0.7cqw rgba(0,0,0,0.8)",
                  }}
                >
                  © ZAKIPEACHF 2026
                </span>
              </div>
            </div>

            {/* Sealed bottom edge */}
            <div
              className={"relative z-10 overflow-hidden"}
              style={{
                height:     "4.6cqw",
                background: "linear-gradient(0deg, #e8e8ec 0%, #d0d0d8 10%, #b8b8c4 25%, #8888a0 50%, #585870 75%, #303048 100%)",
              }}
            >
              {/* Embossed dot texture */}
              <div
                className={"pointer-events-none absolute inset-0"}
                style={{
                  backgroundImage:  "radial-gradient(circle, rgba(0,0,0,0.25) 0.4cqw, rgba(255,255,255,0.06) 0.4cqw, rgba(255,255,255,0.06) 0.7cqw, transparent 0.7cqw)",
                  backgroundSize:   "1.7cqw 1.7cqw",
                  backgroundRepeat: "repeat",
                }}
              />

              {/* Iridescent overlay */}
              <div
                className={"pointer-events-none absolute inset-0 overflow-hidden"}
                style={{ mixBlendMode: "overlay", opacity: 0.5 }}
              >
                <Shine isMoving={inView} seconds={4} />
              </div>
            </div>

            <Foil top={BODY_TOP} onLight={handleLight} />
          </div>

          {/* Idle holo shimmer sweep */}
          {inView && (
            <div className={"pointer-events-none absolute inset-0 z-20 overflow-hidden"} style={foilShape(0)}>
              <div
                className={"absolute inset-0"}
                style={{
                  background:   HOLO_BG,
                  mixBlendMode: "color-dodge",
                  mask:         "linear-gradient(80deg, transparent 40%, black 48%, black 52%, transparent 60%)",
                  WebkitMask:   "linear-gradient(80deg, transparent 40%, black 48%, black 52%, transparent 60%)",
                  animation:    "pc-idle-shimmer 3.5s ease-in-out infinite",
                }}
              />
            </div>
          )}
        </div>

      </div>

      {/* Drop shadow */}
      <div
        className={"mx-auto mt-3 rounded-full opacity-30 blur-lg"}
        style={{
          height:     "6cqw",
          width:      "80%",
          background: "radial-gradient(ellipse, rgba(0,0,0,0.5) 0%, transparent 70%)",
        }}
      />
    </div>
  )
})
