/* eslint-disable @next/next/no-img-element */
import { CardBack } from "@/components/game/card-back"
import { STRIKE_ROUND, STRIKES } from "@/components/game/card-static"
import { cn } from "@/lib/utils"
import { useEffect, useId, useState } from "react"

export const MAX_CARD_LEVEL = 5
/** The colours each gem drifts between: close to each other, but the top one has those of an Eternal card. */
const DRIFTS = [
  [ "#a8a29e", "#93a3b8", "#b5a59a" ],
  [ "#00c878", "#14c8ac", "#5cc93a" ],
  [ "#2f8dff", "#1fb0f5", "#5f7bff" ],
  [ "#fbbf24", "#f99a2c", "#f5d53a" ],
  [ "#a78bfa", "#f472b6", "#67e8f9" ],
]
/** Twice the same colours, so they slide without a seam. */
const slide = ([ a, b, c ]: string[]) => `linear-gradient(120deg, ${a}, ${b} 17%, ${c} 33%, ${a} 50%, ${b} 67%, ${c} 83%, ${a})`

interface CardLevelProps {
  level:    number
  /** Off for cards out of view or standing still. */
  isMoving: boolean
  /** The level just went up: light sweeps over the gem and leaves the new one. The first gem pops in. */
  isFresh?: boolean
  /** The card is shown big by itself, so reaching the top level can be more of a moment. */
  isBig?:   boolean
}

/** The gem on a card's corner that shows its level, and the static around the top one. Sized in cqw of the card. */
export function CardLevel({ level: given, isMoving, isFresh, isBig }: CardLevelProps) {
  const level = Math.min(given, MAX_CARD_LEVEL)
  const src = `/nav/level-${level}.svg`
  const isSwap = !!isFresh && level > 1
  const isSpin = isSwap && !!isBig && level === MAX_CARD_LEVEL
  // The card spins first, and the light comes as it lands.
  const swapDelay = { animationDelay: isSpin ? "0.85s" : undefined }

  return (
    <span className={cn("card-level pointer-events-none absolute inset-0 z-[2] block", !isMoving && "card-level-still")}>
      {level === MAX_CARD_LEVEL && isMoving && (
        <span className={cn(isSwap && !isSpin && "card-gem-after")}>
          <Lightning startsIn={isSpin ? 1 : undefined} />
        </span>
      )}

      {isSpin && <MaxMoment />}

      <span className={cn("absolute -left-[13cqw] -top-[10cqw] isolate block h-[34cqw] w-[34cqw]", isFresh && (isSpin ? "card-gem-spin" : isSwap ? "card-gem" : "card-pop"))} key={level}>
        <LevelGem isMoving={isMoving} label={`Level ${level}`} level={level} />

        {isSwap && (
          <>
            <img alt={""} className={"card-gem-old absolute inset-0 h-full w-full max-w-none"} decoding={"sync"} draggable={false} src={`/nav/level-${level - 1}.svg`} style={swapDelay} />

            <i className={"absolute inset-0"} style={{ mask: `url(${src}) center / contain no-repeat` }}>
              <i className={"card-gem-shine absolute inset-0 bg-white"} style={swapDelay} />
            </i>
          </>
        )}
      </span>
    </span>
  )
}

/** One gem in its shifting colours. Fills its parent, which has to be isolated. */
export function LevelGem({ level, isMoving, label = "" }: { level: number, isMoving: boolean, label?: string }) {
  const src = `/nav/level-${level}.svg`

  return (
    <>
      <img alt={label} className={"h-full w-full max-w-none"} decoding={"sync"} draggable={false} src={src} style={{ filter: "drop-shadow(0 1cqw 1.2cqw rgba(0,0,0,0.7))" }} />

      {isMoving && (
        <i className={"absolute inset-0 overflow-hidden mix-blend-color"} style={{ mask: `url(${src}) center / contain no-repeat` }}>
          <i className={"card-level-drift absolute left-0 top-0 h-[200%] w-[200%]"} style={{ backgroundImage: slide(DRIFTS[level - 1]) }} />
        </i>
      )}
    </>
  )
}

/** Strikes out of the gem along the top and left edges, one shape each. Every card is at another point of the round, unless it has to start in so many seconds. */
function Lightning({ startsIn }: { startsIn?: number }) {
  const id = useId()
  const shift = startsIn !== undefined ? -startsIn : [ ...id ].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) % STRIKE_ROUND
  /** They never overlap. Only the one to be seen is on the page, since even an invisible one keeps the browser drawing. */
  const [ at, setAt ] = useState<{ strike: number, count: number } | null>(null)

  useEffect(() => {
    const from = performance.now() - shift * 1000
    let timer: ReturnType<typeof setTimeout>

    const wait = () => {
      const now = (performance.now() - from) / 1000
      const round = Math.floor(now / STRIKE_ROUND)
      const next = STRIKES.findIndex(({ delay }) => delay > now - round * STRIKE_ROUND)
      const strike = next < 0 ? 0 : next
      const time = (next < 0 ? round + 1 : round) * STRIKE_ROUND + STRIKES[strike].delay

      timer = setTimeout(() => {
        setAt({ strike, count: time })
        wait()
      }, (time - now) * 1000 + 1)
    }

    wait()

    return () => clearTimeout(timer)
  }, [ shift ])

  if (!at) return null

  const { d, colour } = STRIKES[at.strike]

  return (
    <svg
      aria-hidden
      className={"card-level-strike absolute -left-[20cqw] -top-[20cqw] h-[190cqw] w-[140cqw] max-w-none"}
      key={at.count}
      viewBox={"-20 -20 140 190"}
      onAnimationEnd={() => setAt(null)}
    >
      <path d={d} fill={colour} stroke={colour} strokeWidth={2.4} style={{ filter: "blur(1.3px)" }} />
      <path d={d} fill={"#fff"} />
    </svg>
  )
}

/** The back of a card that spins on its way to the top level. Its gem still is the old one. */
export function SpinBack({ radius }: { radius: number }) {
  return (
    <div aria-hidden className={"pointer-events-none absolute inset-0"} style={{ containerType: "inline-size", backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
      <div className={"absolute inset-0 overflow-hidden corner-round"} style={{ borderRadius: radius }}>
        <CardBack />
      </div>

      <img alt={""} className={"card-gem-spin absolute -right-[13cqw] -top-[10cqw] h-[34cqw] w-[34cqw] max-w-none"} decoding={"sync"} src={`/nav/level-${MAX_CARD_LEVEL - 1}.svg`} />
    </div>
  )
}

/** The light that changed the gem goes on over the whole card. */
function MaxMoment() {
  return (
    <i className={"absolute inset-0 overflow-hidden rounded-[8cqw]"}>
      <i className={"card-max-sweep absolute -top-[25%] left-0 h-[150%] w-[70%]"} />
    </i>
  )
}

/** Above the top right corner of a card that was not owned before. Has to sit in a box as wide as the card. */
export function NewPill({ className, isBig }: { className?: string, isBig?: boolean }) {
  return (
    <span className={cn("pointer-events-none absolute inset-0 z-10 block", className)} style={{ containerType: "inline-size" }}>
      <b
        className={"card-pop absolute bottom-[calc(100%+6cqw)] right-0 rounded-full px-[0.58em] py-[0.23em] font-black leading-none text-white"}
        style={{
          fontSize:   isBig ? "7.5cqw" : "clamp(8px, 9.5cqw, 15px)",
          background: "linear-gradient(180deg, #f43f3f, #dc2626 45%, #b91c1c)",
          boxShadow:  "inset 0 0.095em 0 #ffa3a3, inset 0 -0.075em 0 rgba(0,0,0,0.22), 0 0.095em 0 #7f1d1d, 0 0.19em 0 #7f1d1d, 0 0.285em 0 #641414, 0 0.42em 0.26em rgba(0,0,0,0.55)",
          textShadow: "0 0.085em 0 #7f1d1d",
        }}
      >
        NEW
      </b>
    </span>
  )
}

/** What a copy of a card that is already at the top level paid. */
export function CoinPill({ coins, isBig }: { coins: number, isBig?: boolean }) {
  return (
    <span className={"pointer-events-none absolute inset-0 z-10 block"} style={{ containerType: "inline-size" }}>
      <span className={"absolute inset-x-0 bottom-0 flex translate-y-1/2 justify-center"}>
        <b className={"card-pop flex items-center gap-[0.15em] rounded-full bg-amber-300 px-[0.4em] py-[0.15em] leading-none text-stone-950"} style={{ fontSize: isBig ? "10.8cqw" : "clamp(9px, 13cqw, 20px)" }}>
          <img alt={""} className={"h-[1em] w-[1em]"} src={"/coin.svg"} />
          {`+${coins.toLocaleString("en-US")}`}
        </b>
      </span>
    </span>
  )
}
