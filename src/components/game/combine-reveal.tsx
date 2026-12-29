"use client"

/* eslint-disable @next/next/no-img-element */
import { ClaimButton } from "@/components/game/claim-button"
import { cosmeticArt, Framed } from "@/components/game/cosmetic-art"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { GameIcon } from "@/components/game/game-icon"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { cn } from "@/lib/utils"
import { animate, motion, type MotionValue, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import { useEffect, useState } from "react"

export interface CombineCard {
  name:   string
  anime:  string
  image:  string
  rarity: Rarity
}

export interface CombineReward {
  kind:   "frame" | "cover" | "picture"
  /** The file in public/cosmetics. */
  art:    string
  name:   string
  colors: string[]
}

/** merge: the cards slam into a pile. show: the reward is big. done: the cards are back around it. */
type Phase = "merge" | "show" | "done"

const PLAIN_COLORS = [ "#f59e0b", "#fde68a", "#ffffff" ]
const WIDTH = 358
const HEIGHT = 340
/** In seconds: the cards pull back, fly in one after the other, and the pile turns white. */
const WIND = 0.16
const FLY = 0.2
const CHARGE = 0.16
/** Between two cards: many cards come faster. */
const gapOf = (count: number) => Math.min(0.09, 0.5 / count)
const landsAt = (index: number, count: number) => WIND + index * gapOf(count) + FLY
const burstsAt = (count: number) => landsAt(count - 1, count) + CHARGE
const PILE_WIDTH = 104
const SHOW_MS = 1500
const SPARKS = 22
const STREAKS = 14
const STAR = "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)"
const cardWidth = (count: number) => count <= 2 ? 92 : count <= 5 ? 66 : count <= 8 ? 58 : 52

/** Places on an oval around the reward, the first one on top. Two cards face each other. */
function placeOf(index: number, count: number) {
  const width = cardWidth(count)
  const angle = (index / count) * Math.PI * 2 - (count === 2 ? Math.PI : Math.PI / 2)

  return { x: Math.cos(angle) * (WIDTH - width) / 2, y: Math.sin(angle) * (HEIGHT - width * 1.5) / 2 }
}

interface SlotProps {
  card:  CombineCard
  index: number
  count: number
  /** Seconds since the start, up to the burst. */
  time:  MotionValue<number>
  /** From 0 to 1 while the cards go back to their places after the burst. */
  back:  MotionValue<number>
}

function Slot({ card, index, count, time, back }: SlotProps) {
  const width = cardWidth(count)
  const place = placeOf(index, count)
  const lands = landsAt(index, count)
  const lean = (index * 47) % 26 - 13
  /** 0 in its place, 1 on the pile. Speeds up all the way in, so it hits. */
  const flight = useTransform(time, (value) => Math.min(1, Math.max(0, (value - lands + FLY) / FLY)) ** 3)
  // Away from the middle first, like a punch.
  const reach = useTransform(() => time.get() >= burstsAt(count) ? back.get() : (1 + 0.08 * Math.sin(Math.min(1, time.get() / WIND) * Math.PI / 2)) * (1 - flight.get()))
  const x = useTransform(reach, (value) => place.x * value)
  const y = useTransform(reach, (value) => place.y * value)
  const scale = useTransform(() => time.get() >= burstsAt(count) ? 0.4 + 0.6 * back.get() : 1 + (PILE_WIDTH / width - 1) * flight.get())
  const rotate = useTransform(() => time.get() >= burstsAt(count) ? 0 : lean * flight.get())
  // Only the top three of the pile are drawn, or their glows add up.
  const buried = index + 3 < count ? landsAt(index + 3, count) : Infinity
  const opacity = useTransform(() => time.get() >= burstsAt(count) ? Math.min(1, back.get() * 2) : time.get() >= buried ? 0 : 1)
  // The trail is there only in the flight, and a moment after the hit.
  const trail = useTransform(() => time.get() > lands ? Math.max(0, 1 - (time.get() - lands) / 0.1) : flight.get() ** 0.5)
  const angle = Math.atan2(place.y, place.x) * 180 / Math.PI

  return (
    <>
      <span aria-hidden className={"absolute left-1/2 top-1/2"} style={{ rotate: `${angle}deg` }}>
        <motion.span className={"absolute left-0 h-14 -translate-y-1/2 rounded-full"} style={{ opacity: trail, width: Math.hypot(place.x, place.y) * 1.3, background: "linear-gradient(90deg, #ffffffb3, transparent)", maskImage: "linear-gradient(transparent, #000 50%, transparent)" }} />
      </span>

      <motion.div className={"absolute left-1/2 top-1/2"} style={{ x, y, scale, rotate, opacity, width, marginLeft: -width / 2, marginTop: -width * 0.75 }}>
        <GameCard noParticles anime={card.anime} image={card.image} name={card.name} rarity={card.rarity} static={count > 5} />
      </motion.div>
    </>
  )
}

/** The reward as it looks when worn. */
function Reward({ reward, image }: { reward: CombineReward, image: string }) {
  const { kind, art, name } = reward

  if (kind === "frame") {
    return (
      <Framed frame={art} size={96}>
        <img alt={""} className={"h-full w-full rounded-full object-cover object-[50%_12%]"} draggable={false} src={image} />
      </Framed>
    )
  }

  return <img alt={name} className={cn("block border border-white/30 object-cover", kind === "cover" ? "h-19 w-38 rounded-xl" : "h-21 w-21 rounded-full")} draggable={false} src={cosmeticArt(art)} />
}

/** The flash, streaks of light and stars of the moment the cards meet. */
function Burst({ colors }: { colors: string[] }) {
  return (
    <span aria-hidden className={"pointer-events-none absolute left-1/2 top-1/2"}>
      <motion.span animate={{ opacity: [ 0, 0.95, 0 ], scale: [ 0.3, 1.3, 1.7 ] }} className={"absolute -left-60 -top-60 h-120 w-120 rounded-full"} style={{ background: `radial-gradient(circle, #fff, ${colors[0]} 22%, transparent 70%)` }} transition={{ duration: 0.75, times: [ 0, 0.18, 1 ] }} />

      {Array.from({ length: STREAKS }, (_, i) => (
        <span className={"absolute left-0 top-0"} key={i} style={{ rotate: `${(i / STREAKS) * 360 + (i * 37) % 13}deg` }}>
          <motion.span
            animate={{ x: 90 + (i * 47) % 80, scaleX: [ 0.2, 1, 0.1 ], opacity: [ 0, 1, 0 ] }}
            className={"absolute -top-[1.5px] left-0 h-[3px] w-24 rounded-full"}
            initial={{ x: 20, opacity: 0 }}
            style={{ background: `linear-gradient(90deg, transparent, ${colors[1] ?? "#fff"} 60%, #fff)` }}
            transition={{ delay: (i % 3) * 0.05, duration: 0.6, ease: "easeOut" }}
          />
        </span>
      ))}

      {Array.from({ length: SPARKS }, (_, i) => {
        const angle = (i / SPARKS) * Math.PI * 2
        const far = 120 + (i * 53) % 90

        return <motion.span animate={{ x: Math.cos(angle) * far, y: Math.sin(angle) * far, opacity: [ 1, 1, 0 ], scale: [ 1, 1, 0.2 ] }} className={"absolute -left-1.5 -top-1.5 h-3.5 w-3.5"} initial={{ x: 0, y: 0 }} key={i} style={{ clipPath: STAR, background: i % 3 ? colors[i % colors.length] : "#fff" }} transition={{ duration: 0.8 + (i % 4) * 0.14, ease: "easeOut" }} />
      })}
    </span>
  )
}

interface CombineRevealProps {
  title:   string
  cards:   CombineCard[]
  /** null for a set that only gives its title. */
  reward:  CombineReward | null
  /** The player's own picture, shown inside a frame. */
  image:   string
  onClose: () => void
}

/** Over the whole screen: the cards of a set the player worked out meet and turn into its reward. */
export function CombineReveal({ title, cards, reward, image, onClose }: CombineRevealProps) {
  const time = useMotionValue(0)
  const back = useMotionValue(0)
  const isReduced = useReducedMotion()
  const { play } = useGameSound()
  const [ phase, setPhase ] = useState<Phase>("merge")
  const count = cards.length
  const isBig = phase === "show"
  const colors = reward?.colors.length ? reward.colors : PLAIN_COLORS
  const isOpen = phase !== "merge"
  const burst = burstsAt(count)
  /** How hard the last card hit, fading until the next one. */
  const hit = useTransform(time, (value) => {
    const last = cards.findLastIndex((_, i) => landsAt(i, count) <= value)

    return last < 0 || value >= burst ? 0 : Math.max(0, 1 - (value - landsAt(last, count)) / 0.12) * (0.5 + 0.5 * (last + 1) / count)
  })
  const thump = useTransform(() => 1 + 0.12 * hit.get() - 0.2 * Math.max(0, 1 - (burst - time.get()) / CHARGE) * (time.get() < burst ? 1 : 0))
  const jolt = useTransform(hit, (value) => Math.sin(value * 21) * value * 7)
  const glow = useTransform(() => time.get() >= burst ? 0.9 : 0.15 + 0.4 * time.get() / burst + 0.2 * hit.get())
  const glowScale = useTransform(() => 0.7 + 0.35 * Math.min(1, time.get() / burst) + 0.1 * hit.get())
  const white = useTransform(time, (value) => value >= burst ? 0 : Math.max(0, 1 - (burst - value) / CHARGE))

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const run = animate(time, [ 0, burst ], {
      duration:   isReduced ? 0 : burst,
      ease:       "linear",
      onComplete: () => {
        setPhase("show")
        play("reveal-prismatic")
        timer = setTimeout(() => setPhase("done"), SHOW_MS)
      },
    })
    // One for each card, higher and higher.
    const hits = isReduced ? [] : Array.from({ length: count }, (_, i) => setTimeout(() => play("card-swipe", { rate: 1 + 0.6 * i / count }), (landsAt(i, count) - 0.06) * 1000))

    return () => {
      run.stop()
      clearTimeout(timer)
      hits.forEach(clearTimeout)
    }
  }, [ burst, count, isReduced, play, time ])

  useEffect(() => {
    if (phase !== "done") return

    const run = animate(back, 1, isReduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 21 })

    return () => run.stop()
  }, [ back, isReduced, phase ])

  return (
    <motion.div animate={{ opacity: 1 }} aria-label={title} aria-modal={"true"} className={"fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-stone-950/92 px-4"} exit={{ opacity: 0 }} initial={{ opacity: 0 }} role={"dialog"} transition={{ duration: 0.2 }} onClick={isOpen ? onClose : undefined}>
      <motion.h2 animate={{ opacity: isOpen ? 1 : 0 }} className={"mb-6 text-center text-2xl font-semibold text-stone-50"} initial={false}>{title}</motion.h2>

      <motion.div animate={isBig ? { x: [ 0, -10, 9, -6, 4, -2, 0 ], y: [ 0, 6, -7, 4, -2, 1, 0 ] } : undefined} className={"relative shrink-0"} style={{ width: WIDTH, height: HEIGHT }} transition={{ duration: 0.34, ease: "linear" }}>
        <motion.span aria-hidden className={"absolute left-1/2 top-1/2 -ml-32 -mt-32 h-64 w-64 rounded-full"} style={{ opacity: glow, scale: glowScale, background: `radial-gradient(circle, ${colors[0]}, transparent 68%)` }} />

        {isBig && (
          <motion.span
            aria-hidden
            animate={{ opacity: 0.55, rotate: 90 }}
            className={"absolute -inset-6 rounded-full"}
            initial={{ opacity: 0, rotate: 0 }}
            style={{ background: `repeating-conic-gradient(${colors[1]} 0 7deg, transparent 12deg 25deg, ${colors[1]} 30deg)`, maskImage: "radial-gradient(circle, #000 10%, transparent 66%)" }}
            transition={{ opacity: { duration: 0.4 }, rotate: { duration: 9, ease: "linear" }}}
          />
        )}

        <motion.div className={"pointer-events-none absolute inset-0"} style={{ scale: thump, x: jolt }}>
          {cards.map((card, i) => <Slot back={back} card={card} count={count} index={i} key={card.image} time={time} />)}
          <motion.span aria-hidden className={"absolute left-1/2 top-1/2 h-41 w-28 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white"} style={{ opacity: white, boxShadow: `0 0 60px 20px ${colors[1] ?? "#fff"}` }} />
        </motion.div>

        <div className={"pointer-events-none absolute inset-0 flex items-center justify-center"}>
          {isOpen && (
            <motion.div animate={{ scale: isBig ? 1.9 : 1, filter: "brightness(1)" }} initial={{ scale: 0.7, filter: "brightness(5)" }} transition={{ type: "spring", stiffness: 520, damping: 17, filter: { duration: 0.35 }}}>
              {reward ? <Reward image={image} reward={reward} /> : <GameIcon name={"star"} size={84} />}
            </motion.div>
          )}
        </div>

        {isBig && <Burst colors={colors} />}
      </motion.div>

      <motion.div animate={{ opacity: isOpen ? 1 : 0, y: isOpen ? 0 : 12 }} className={"mt-6 flex w-full max-w-[358px] flex-col items-center text-center"} initial={false} transition={{ delay: isOpen ? 0.25 : 0 }}>
        <p aria-live={"polite"} className={"text-[1.0625rem]/5.5 text-stone-200"}>{isOpen ? reward ? `New ${reward.kind}: ${reward.name}` : `New title: ${title}` : ""}</p>
        <ClaimButton claiming={false} className={"mt-4 h-12 w-full"} disabled={!isOpen}>Nice</ClaimButton>
      </motion.div>
    </motion.div>
  )
}
