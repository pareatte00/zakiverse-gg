/* eslint-disable @next/next/no-img-element */
"use client"

import { useChallenges } from "@/components/provider/ChallengeProvider"
import { CardLevel } from "@/components/game/card-level"
import { type CardEvent, EventFrame, EventParticles, EVENTS } from "@/components/game/event-effect"
import { Badge } from "@/components/ui/badge"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import { smoothCorners, smoothRing } from "@/lib/smooth-corners"
import { cn } from "@/lib/utils"
import { useInView } from "framer-motion"
import { useEffect, useRef, useState } from "react"

export type Rarity = "common" | "rare" | "epic" | "legendary" | "prismatic"

interface RarityConfig {
  /** Colour of the edge; empty when rainbowBorder shows through. */
  edge:           string
  glow:           string
  labelColor:     string
  nameColor:      string
  nameStyle?:     React.CSSProperties
  pulseGlow:      string
  rainbowBorder?: string
  shimmer:        boolean
  sparkles:       boolean
}

// In cqw: a card is 100 wide and 150 high, and the art's corners follow the outer ones.
const EDGE = 2.5
const CORNER = 8
const EDGE_WIDTH = `${EDGE}cqw`
const OUTER_CORNERS = smoothCorners(100, 150, CORNER)
const INNER_CORNERS = smoothCorners(100 - 2 * EDGE, 150 - 2 * EDGE, CORNER - EDGE)

/** Cuts a layer on top of a card to a border with the card's own shape, over its coloured edge. */
export const CARD_RING = smoothRing(100, 150, CORNER, EDGE)
const RARITY_CONFIG: Record<Rarity, RarityConfig> = {
  common: {
    edge:       "bg-stone-600",
    glow:       "",
    labelColor: "text-stone-500",
    nameColor:  "text-stone-400",
    pulseGlow:  "",
    shimmer:    false,
    sparkles:   false,
  },
  rare: {
    edge:       "bg-blue-500",
    glow:       "shadow-[0_0_12px_rgba(59,130,246,0.4),0_0_24px_rgba(59,130,246,0.15)]",
    labelColor: "text-blue-400",
    nameColor:  "text-blue-400",
    pulseGlow:  "",
    shimmer:    false,
    sparkles:   false,
  },
  epic: {
    edge:          "",
    glow:          "shadow-[0_0_12px_rgba(168,85,247,0.3)]",
    labelColor:    "text-purple-400",
    nameColor:     "text-purple-400",
    pulseGlow:     "0 0 20px rgba(168,85,247,0.6), 0 0 40px rgba(168,85,247,0.25)",
    rainbowBorder: "linear-gradient(135deg, #a855f7, #7c3aed, #c084fc, #a855f7)",
    shimmer:       false,
    sparkles:      false,
  },
  legendary: {
    edge:          "",
    glow:          "shadow-[0_0_12px_rgba(245,158,11,0.3)]",
    labelColor:    "text-amber-400",
    nameColor:     "text-amber-400",
    pulseGlow:     "0 0 24px rgba(245,158,11,0.6), 0 0 48px rgba(245,158,11,0.3), 0 0 72px rgba(245,158,11,0.1)",
    rainbowBorder: "linear-gradient(135deg, #ef4444, #f59e0b, #fde68a, #f59e0b, #ef4444)",
    shimmer:       true,
    sparkles:      false,
  },
  prismatic: {
    edge:       "",
    glow:       "shadow-[0_0_12px_rgba(34,211,238,0.3)]",
    labelColor: "text-cyan-300",
    nameColor:  "",
    nameStyle:  {
      background:           "linear-gradient(90deg, #c4b5fd, #f9a8d4, #a5f3fc, #ddd6fe, #c4b5fd)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor:  "transparent",
      animation:            "gc-rainbow 4s linear infinite",
    },
    pulseGlow:     "0 0 24px rgba(34,211,238,0.6), 0 0 48px rgba(232,121,249,0.35), 0 0 72px rgba(34,211,238,0.15)",
    rainbowBorder: "conic-gradient(from 0deg, #c4b5fd, #f9a8d4, #a5f3fc, #ddd6fe, #fbcfe8, #99f6e4, #c4b5fd)",
    shimmer:       true,
    sparkles:      true,
  },
}
const HOLO_BG = "linear-gradient(135deg, #c4b5fd40, #f9a8d440, #a5f3fc40, #ddd6fe40, #fbcfe840, #99f6e440, #c4b5fd40)"
/** Left out on event cards, where it would cover the corner item. */
const CORNER_SPARKLE = 0
const SPARKLES = [
  { top: "10%", right: "6%", size: 8, bg: "#67e8f9", shadow: "0 0 8px 3px rgba(34,211,238,0.7)", delay: "0s" },
  { top: "50%", left: "4%", size: 6, bg: "#f0abfc", shadow: "0 0 8px 3px rgba(232,121,249,0.7)", delay: "0.7s" },
  { top: "62%", right: "10%", size: 5, bg: "#a5f3fc", shadow: "0 0 6px 3px rgba(34,211,238,0.6)", delay: "1.4s" },
  { top: "30%", left: "8%", size: 4, bg: "#e9d5ff", shadow: "0 0 6px 3px rgba(232,121,249,0.6)", delay: "2.1s" },
]
const CARD_KEYFRAMES = `
@keyframes gc-glow-pulse {
  0%, 100% { opacity: 0.3; }
  50%      { opacity: 1; }
}
@keyframes gc-shimmer {
  0%   { left: -50%; }
  100% { left: 150%; }
}
@keyframes gc-sparkle {
  0%, 100% { transform: none; opacity: 0.9; }
  50%      { transform: translateY(-14px); opacity: 0.2; }
}
@keyframes gc-rainbow {
  0%   { filter: hue-rotate(0deg); }
  100% { filter: hue-rotate(360deg); }
}
@keyframes gc-fade-in {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes gc-slide-text {
  0%, 20%  { transform: translateX(0); }
  40%, 80% { transform: translateX(var(--gc-slide, 0px)); }
  100%     { transform: translateX(0); }
}
`

function SlidingText({ children, className, containerClassName, hovered, style }: {
  children:            React.ReactNode
  className?:          string
  containerClassName?: string
  hovered?:            boolean
  style?:              React.CSSProperties
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [ slideDistance, setSlideDistance ] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    const text = textRef.current
    if (!container || !text) return

    function check() {
      const diff = text!.scrollWidth - container!.clientWidth

      setSlideDistance(diff > 0 ? diff : 0)
    }

    check()
    const observer = new ResizeObserver(check)

    observer.observe(container)

    return () => observer.disconnect()
  }, [ children ])

  const shouldSlide = hovered && slideDistance > 0

  return (
    <span className={cn("flex overflow-hidden", containerClassName)} ref={containerRef}>
      <span
        className={cn("shrink-0 whitespace-nowrap", className)}
        ref={textRef}
        style={{
          ...style,
          "--gc-slide": slideDistance > 0 ? `-${slideDistance + 4}px` : undefined,
          animation:    shouldSlide ? "gc-slide-text 10s linear infinite" : undefined,
          transform:    !shouldSlide ? "translateX(0)" : undefined,
          transition:   !shouldSlide ? "transform 0.3s ease" : undefined,
        } as React.CSSProperties}
      >
        {children}
      </span>
    </span>
  )
}

const STARE_MS = 60_000
/** A card is this much wider than high, and its picture is drawn this much bigger than fits. */
const CARD_SHAPE = 2 / 3
const PICTURE_SCALE = 1.1
/** Whether a picture leaves no edge of the card free, so nothing behind it can be seen. */
const fillsCard = ({ naturalWidth, naturalHeight }: HTMLImageElement) => {
  const shape = naturalWidth / naturalHeight / CARD_SHAPE

  return Math.min(shape, 1 / shape) * PICTURE_SCALE >= 1
}

interface GameCardProps {
  actions?:         React.ReactNode
  anime?:           string
  /** Shown beside the card while it is open, in a box as big as the card. */
  aside?:           React.ReactNode
  backgroundImage?: string
  className?:       string
  event?:           CardEvent | null
  /** Shown under the card while it is open. */
  footer?:          React.ReactNode
  image?:           string
  /** Shown as a gem on the corner. Copies of a card raise it. */
  level?:           number | null
  /** The level changed just now, so its gem pops in. */
  isLevelFresh?:    boolean
  /** Reaching the top level is more of a moment on a card shown by itself. */
  isLevelBig?:      boolean
  /** Not owned: gray and still in the grid, full colour once opened. */
  missing?:         boolean
  name:             string
  noModal?:         boolean
  /** Keeps the event look but nothing flies out of the card. */
  noParticles?:     boolean
  rarity?:          Rarity
  static?:          boolean
  /** Only shown on event cards; the others have nothing special to tell. */
  tag?:             string
  tiltDelay?:       number
}

export function GameCard({ name, anime, aside, image, level, isLevelFresh, isLevelBig, backgroundImage, event: eventName, footer, rarity = "common", className, actions, noModal = false, noParticles = false, missing = false, static: alwaysStatic = false, tag: tagName, tiltDelay = 100 }: GameCardProps) {
  const config = RARITY_CONFIG[rarity]
  // The API may know an event this build does not.
  const event = eventName && eventName in EVENTS ? eventName : undefined
  const tag = event && tagName
  const cardRef = useRef<HTMLDivElement>(null)
  const inView = useInView(cardRef)
  const bgRef = useRef<HTMLImageElement>(null)
  const fgRef = useRef<HTMLImageElement>(null)
  const shimmerRef = useRef<HTMLDivElement>(null)
  const [ expanded, setExpanded ] = useState(false)
  const [ hovered, setHovered ] = useState(false)
  /** The picture hides the blurred one behind it. Blurring that one anyway made scrolling slow. */
  const [ isFilled, setIsFilled ] = useState(false)
  const { unlock } = useChallenges()
  const grayed = missing && !expanded
  const isStatic = alwaysStatic || grayed
  const flies = !!event && !isStatic && !noParticles
  const touchActiveRef = useRef(false)
  const touchTimerRef = useRef<ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    if (!expanded) return

    const id = setTimeout(() => unlock("stare"), STARE_MS)

    return () => clearTimeout(id)
  }, [ expanded, unlock ])

  function handleExpand() {
    const card = cardRef.current

    if (card) {
      card.style.transform = ""
      card.style.transition = ""
    }

    setExpanded(true)
  }

  function handleTouchMoveCapture(e: TouchEvent) {
    if (!touchActiveRef.current) return

    e.preventDefault()
    const touch = e.touches[0]
    if (touch) applyTilt(touch.clientX, touch.clientY)
  }

  const touchMoveRef = useRef(handleTouchMoveCapture)
  touchMoveRef.current = handleTouchMoveCapture

  function handleTouchStart() {
    touchTimerRef.current = setTimeout(() => {
      touchActiveRef.current = true
      const card = cardRef.current
      if (card) card.addEventListener("touchmove", touchMoveRef.current, { passive: false })
    }, tiltDelay)
  }

  function handleTouchEnd() {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current)

    const card = cardRef.current
    if (card && touchActiveRef.current) card.removeEventListener("touchmove", touchMoveRef.current)

    touchActiveRef.current = false
    resetTilt()
  }

  function applyTilt(clientX: number, clientY: number) {
    const card = cardRef.current
    if (!card) return

    if (!hovered) setHovered(true)

    const rect = card.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const maxAngle = 15
    const rotateY = Math.max(-maxAngle, Math.min(maxAngle, ((x - centerX) / centerX) * maxAngle))
    const rotateX = Math.max(-maxAngle, Math.min(maxAngle, ((centerY - y) / centerY) * maxAngle))

    card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
    card.style.transition = "transform 0.1s ease"

    if (bgRef.current) {
      const bx = ((x - centerX) / centerX) * -4
      const by = ((y - centerY) / centerY) * -4
      bgRef.current.style.transform = `scale(1.15) translate(${bx}px, ${by}px)`
    }

    if (fgRef.current) {
      const fx = ((x - centerX) / centerX) * 8
      const fy = ((y - centerY) / centerY) * 8
      fgRef.current.style.transform = `scale(1.1) translate(${fx}px, ${fy}px)`
    }

    if (shimmerRef.current) {
      const hue = ((x / rect.width) + (y / rect.height)) * 180
      shimmerRef.current.style.filter = `hue-rotate(${hue}deg)`
      shimmerRef.current.style.opacity = "1"
      shimmerRef.current.style.visibility = "visible"
    }
  }

  function resetTilt() {
    setHovered(false)

    const card = cardRef.current
    if (!card) return

    card.style.transform = "perspective(600px) rotateX(0deg) rotateY(0deg)"
    card.style.transition = "transform 0.3s ease-out"

    if (bgRef.current) {
      bgRef.current.style.transform = "scale(1.15) translate(0px, 0px)"
      bgRef.current.style.transition = "transform 0.3s ease-out, visibility 0.3s"
    }

    if (fgRef.current) {
      fgRef.current.style.transform = "scale(1.1) translate(0px, 0px)"
      fgRef.current.style.transition = "transform 0.3s ease-out"
    }

    if (shimmerRef.current) {
      shimmerRef.current.style.opacity = "0"
      shimmerRef.current.style.visibility = "hidden"
      shimmerRef.current.style.transition = "opacity 0.3s ease-out, visibility 0.3s"
    }
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    applyTilt(e.clientX, e.clientY)
  }

  useEffect(() => {
    return () => {
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current)

      // eslint-disable-next-line react-hooks/exhaustive-deps
      const card = cardRef.current
      if (card && touchActiveRef.current) card.removeEventListener("touchmove", touchMoveRef.current)
    }
  }, [])

  return (
    <>
      {/* With a name it is on the page once, not once for every card */}
      <style href={"game-card"} precedence={"default"}>{CARD_KEYFRAMES}</style>
      {/* Grid placeholder when expanded */}
      {expanded && <div className={cn("aspect-[2/3] w-full", className)} />}

      {/* Dark backdrop */}
      {expanded && (
        <div
          className={"fixed inset-0 z-[60] bg-stone-950/92"}
          style={{ animation: "gc-fade-in 0.2s ease" }}
          onClick={() => setExpanded(false)}
        />
      )}

      {/* Centering wrapper when expanded, transparent to layout when not */}
      <div className={cn(expanded ? "fixed inset-0 z-[61] flex items-center justify-center pointer-events-none" : cn("contents", className))}>
        <div className={cn("relative", expanded ? "w-[min(16rem,62vw,37dvh)]" : "w-full", expanded && footer && "mb-17", grayed && "brightness-[0.45] grayscale")}>
          {flies && inView && (
            <div className={"pointer-events-none absolute inset-x-0 top-0 aspect-[2/3]"} style={{ containerType: "inline-size" }}>
              <EventParticles event={event} />
            </div>
          )}

          <div
            className={cn(
              "aspect-[2/3] w-full pointer-events-auto",
              // Above the particles of the cards around it.
              !isStatic && !noParticles && "relative z-[1]",
              !expanded && !noModal && "cursor-pointer",
            )}
            ref={cardRef}
            style={{
              containerType:  "inline-size",
              transformStyle: "preserve-3d",
              animation:      expanded ? "gc-fade-in 0.2s ease" : undefined,
            }}
            onClick={!noModal && !expanded ? handleExpand : undefined}
            onMouseLeave={!isStatic ? resetTilt : undefined}
            onMouseMove={!isStatic ? handleMouseMove : undefined}
            onTouchCancel={!isStatic ? handleTouchEnd : undefined}
            onTouchEnd={!isStatic ? handleTouchEnd : undefined}
            onTouchStart={!isStatic ? handleTouchStart : undefined}
          >
            {/* Pulsing glow layer */}
            {config.pulseGlow && (
              <div
                className={"absolute inset-0 rounded-[8cqw] corner-round"}
                style={{
                  boxShadow: config.pulseGlow,
                  animation: inView ? "gc-glow-pulse 2s ease-in-out infinite" : undefined,
                }}
              />
            )}

            {/* Steady glow. On its own layer: the cut corners below would cut it off */}
            {config.glow && <div className={cn("absolute inset-0 rounded-[8cqw] corner-round", config.glow)} />}

            {/* Rainbow border layer */}
            {config.rainbowBorder && (
              <div
                className={"absolute inset-0"}
                style={{
                  clipPath:   OUTER_CORNERS,
                  background: config.rainbowBorder,
                  animation:  rarity === "prismatic" && inView ? "gc-rainbow 4s linear infinite" : undefined,
                }}
              />
            )}

            {/* Card body */}
            <div className={"relative h-full select-none"} style={{ padding: EDGE_WIDTH }}>
              {/* Coloured edge. Beside the art, not around it: Chrome can drop a clip-path that holds another one */}
              {config.edge && <div className={cn("absolute inset-0", config.edge)} style={{ clipPath: OUTER_CORNERS }} />}

              <div className={"relative h-full overflow-hidden bg-stone-900"} style={{ clipPath: INNER_CORNERS }}>
                {/* Art area */}
                <div className={"relative h-full overflow-hidden bg-stone-800"}>
                  {backgroundImage && image
                    ? (
                      <>
                        <img
                          alt={""}
                          className={"pointer-events-none absolute inset-0 h-full w-full object-cover"}
                          draggable={false}
                          ref={bgRef}
                          src={backgroundImage}
                          style={{
                            transform:  "scale(1.15)",
                            visibility: isFilled && !hovered && !expanded ? "hidden" : undefined,
                            transition: "transform 0.1s ease",
                            // The same picture twice needs the back one out of focus.
                            filter:     backgroundImage === image ? "blur(6px) brightness(0.55)" : undefined,
                          }}
                        />

                        <img
                          alt={name}
                          className={"pointer-events-none absolute inset-0 h-full w-full object-contain"}
                          draggable={false}
                          ref={fgRef}
                          src={image}
                          style={{ transform: `scale(${PICTURE_SCALE})`, transition: "transform 0.1s ease" }}
                          onLoad={(e) => setIsFilled(fillsCard(e.currentTarget))}
                        />
                      </>
                    )
                    : image
                      ? (
                        <img
                          alt={name}
                          className={"pointer-events-none h-full w-full scale-105 object-cover"}
                          draggable={false}
                          src={image}
                        />
                      )
                      : (
                        <div className={"flex h-full items-center justify-center text-stone-700"}>
                          <svg
                            className={"h-1/3 w-1/3 opacity-30"}
                            fill={"none"}
                            stroke={"currentColor"}
                            strokeWidth={1}
                            viewBox={"0 0 24 24"}
                          >
                            <path
                              d={"M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0"}
                              strokeLinecap={"round"}
                              strokeLinejoin={"round"}
                            />
                          </svg>
                        </div>
                      )}
                </div>

                {/* Under the info overlay, so the line fades out toward the name */}
                {event && <EventFrame event={event} />}

                {/* Info overlay, bottom up: anime, name, tag. The fade is shorter without a tag */}
                <div
                  className={"relative pointer-events-none absolute inset-x-0 bottom-[50cqw]!"}
                  style={{
                    height:     "35%",
                    background: tag
                      ? "linear-gradient(to top, rgba(12,10,9,0.95) 0%, rgba(12,10,9,0.75) 45%, transparent 100%)"
                      : "linear-gradient(to top, rgba(12,10,9,0.95) 0%, rgba(12,10,9,0.75) 38%, transparent 85%)",
                  }}
                >
                  <SlidingText
                    className={cn("font-semibold leading-tight", config.nameColor)}
                    containerClassName={cn(
                      "absolute left-[5cqw] right-[23cqw]",
                      anime ? "bottom-[16cqw]" : "bottom-[8cqw]",
                    )}
                    hovered={hovered}
                    style={{
                      fontSize: "8cqw",
                      ...config.nameStyle,
                      ...(!inView && { animation: undefined }),
                    }}
                  >
                    {name}
                  </SlidingText>

                  {anime && (
                    <SlidingText
                      className={"text-stone-400 italic leading-tight"}
                      containerClassName={"absolute left-[5cqw] right-[23cqw] bottom-[8cqw]"}
                      hovered={hovered}
                      style={{ fontSize: "6cqw" }}
                    >
                      {anime}
                    </SlidingText>
                  )}

                  {/* Rarity symbol, beside the name so it stays off the art */}
                  <img
                    alt={RARITY_COLORS[rarity].name}
                    className={"absolute bottom-[7.5cqw] right-[4.5cqw] h-[16cqw] w-[16cqw]"}
                    draggable={false}
                    src={RARITY_COLORS[rarity].icon}
                  />

                  {/* Tag badge, just above the name. Drawn at 4x and scaled down: browsers place text this small on whole pixels, which left it off-centre */}
                  {event && tag && (
                    <Badge
                      className={cn("absolute left-[5cqw] w-max origin-bottom-left scale-25 whitespace-nowrap border-4 px-[12cqw] pb-[calc(4cqw+1.5px)] pt-[calc(4cqw-1.5px)] capitalize leading-none backdrop-blur-2xl", EVENTS[event].badge)}
                      style={{ fontSize: "18cqw", bottom: anime ? "27.5cqw" : "19.5cqw" }}
                    >
                      {tag}
                    </Badge>
                  )}
                </div>

                {/* Holo color shift — follows cursor */}
                {config.shimmer && (
                  <div
                    className={"pointer-events-none absolute inset-0"}
                    ref={shimmerRef}
                    style={{
                      background:   HOLO_BG,
                      mixBlendMode: "color-dodge",
                      opacity:      0,
                      visibility:   "hidden",
                      transition:   "opacity 0.2s ease, filter 0.15s ease",
                    }}
                  />
                )}

                {/* Sparkle particles */}
                {config.sparkles && inView && SPARKLES.map((s, i) => !(event && i === CORNER_SPARKLE) && (
                  <span
                    className={"scroll-rest pointer-events-none absolute rounded-full"}
                    key={i}
                    style={{
                      top:             s.top,
                      left:            "left" in s ? s.left : undefined,
                      right:           "right" in s ? s.right : undefined,
                      height:          s.size,
                      width:           s.size,
                      backgroundColor: s.bg,
                      boxShadow:       s.shadow,
                      animation:       `gc-sparkle 2s ease-in-out infinite ${s.delay}`,
                    }}
                  />
                ))}

                {/* Actions overlay */}
                {actions && (
                  <div className={"pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity [*:hover>&]:pointer-events-auto [*:hover>&]:opacity-100"}>
                    <div className={"absolute right-[4cqw] top-[4cqw] flex flex-col gap-[2cqw]"}>
                      {actions}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!!level && !grayed && <CardLevel isBig={isLevelBig} isFresh={isLevelFresh} isMoving={inView && !isStatic} level={level} />}
          </div>

          {/* Out of the flow, so the gems find the middle of the card. The room under the card is for the footer */}
          {expanded && aside && <div className={"pointer-events-none absolute inset-0"}>{aside}</div>}

          {expanded && footer && (
            <div className={"pointer-events-none absolute left-1/2 top-full z-[2] mt-6 w-[min(480px,100vw)] -translate-x-1/2"} style={{ animation: "gc-fade-in 0.3s ease" }}>
              {footer}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
