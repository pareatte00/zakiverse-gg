"use client"

import { CardBack } from "@/components/game/card-back"
import { MAX_CARD_LEVEL } from "@/components/game/card-level"
import { EchoCard } from "@/components/game/echo-card"
import { GameButton } from "@/components/game/game-button"
import { CardCover, CLIMBS_AFTER } from "@/components/game/pack-opening-3d/card-cover"
import { LevelLadder } from "@/components/game/pack-opening/level-ladder"
import { enrichCard } from "@/components/game/pack-opening/use-pack-opening"
import { echoPick } from "@/lib/api/db/api.echo"
import { useUser } from "@/components/provider/UserProvider"
import type { EchoCardPayload, EchoPayload, EchoPickPayload } from "@/lib/api/db/api.echo"
import { ECHO_PER_ROW, echoCards, echoTitle, echoTopRow } from "@/lib/echo"
import { WHIRL, whirlKeyframes } from "@/lib/card-whirl"
import { useQuiet } from "@/lib/hook/use-quiet"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { timeLeft } from "@/lib/time-left"
import { cn } from "@/lib/utils"
import { motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

/** Expired, own pack, already picked: trying again cannot help. */
const CLOSED_CODES = [ "ECH-001", "ECH-003", "ECH-004" ]
/** Same curve as the bottom sheet, so both open and close alike. */
const SLIDE = { duration: 0.35, ease: [ 0.32, 0.72, 0, 1 ] as const }
const CARD_MARGIN = 16
const FLIP_MS = 450
/** The pick turns over first, then the others, and it goes to the middle alone once they were seen. */
const OTHERS_AFTER_MS = FLIP_MS + 150
const ZOOM_AFTER_MS = OTHERS_AFTER_MS + FLIP_MS + 900
const ZOOM_MS = 350
/** How much bigger it gets, and the room around it in card heights. */
const PICKED = 2.3
const PICKED_ROOM = 0.35

/** look: face up. shuffle and choose: face down. result: the pick is up, then the rest. */
type Phase = "look" | "shuffle" | "choose" | "picking" | "result"

function shuffled<T>(items: T[]) {
  const out = [ ...items ]

  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))

    ;[ out[i], out[j] ] = [ out[j], out[i] ]
  }

  return out
}

/** Where a place in the hand is, in card widths and heights from the middle. */
function place(index: number, total: number) {
  const topRow = echoTopRow(total)
  const rows = Math.ceil(total / ECHO_PER_ROW)
  const row = index < topRow ? 0 : 1 + Math.floor((index - topRow) / ECHO_PER_ROW)
  const inRow = row === 0 ? topRow : ECHO_PER_ROW
  const column = row === 0 ? index : (index - topRow) % ECHO_PER_ROW

  return { x: (column - (inRow - 1) / 2) * 108, y: (row - (rows - 1) / 2) * 106 }
}

interface EchoPickOverlayProps {
  echo:         EchoPayload
  tickets:      number
  nextTicketAt: string | null
  onPicked:     () => Promise<void>
  onClose:      () => void
}

export function EchoPickOverlay({ echo, tickets, nextTicketAt, onPicked, onClose }: EchoPickOverlayProps) {
  const { play } = useGameSound()
  const { setCoin } = useUser()
  const reducedMotion = useReducedMotion()
  const [ phase, setPhase ] = useState<Phase>("look")
  const [ places, setPlaces ] = useState(() => echo.cards.map((_, i) => i))
  const [ whirl, setWhirl ] = useState<{ from: number[], to: number[] } | null>(null)
  const [ whirling, setWhirling ] = useState(false)
  const [ faces, setFaces ] = useState<EchoCardPayload[]>(() => echoCards(echo))
  const [ chosen, setChosen ] = useState<number | null>(null)
  const [ big, setBig ] = useState(PICKED)
  const [ hasLanded, setHasLanded ] = useState(false)
  const [ othersUp, setOthersUp ] = useState(false)
  const [ isZoomed, setIsZoomed ] = useState(false)
  const [ result, setResult ] = useState<EchoPickPayload | null>(null)
  const [ error, setError ] = useState<string | null>(null)
  const [ closed, setClosed ] = useState(false)
  const handRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const busy = phase === "shuffle" || phase === "picking"

  useQuiet(true)

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null

    document.body.style.overflow = "hidden"
    dialogRef.current?.focus()

    return () => {
      document.body.style.overflow = ""
      before?.focus()
    }
  }, [])

  useEffect(() => {
    if (!whirl) return

    const animations: Animation[] = []
    const ids = [
      // The cards have turned over by now.
      setTimeout(() => {
        const cards = [ ...handRef.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [] ]

        play("card-swipe")
        setWhirling(true)
        // The new places are taken underneath: the whirl hides that, and ends on them.
        setPlaces(whirl.to)
        cards.forEach((card, i) => {
          const from = place(whirl.from[i], cards.length)
          const to = place(whirl.to[i], cards.length)

          animations.push(card.animate(whirlKeyframes(whirl.from[i], cards.length, from, to, card.offsetWidth, card.offsetHeight), WHIRL.end))
        })
      }, FLIP_MS),
      setTimeout(() => play("card-swipe"), FLIP_MS + WHIRL.spin),
      setTimeout(() => play("card-swipe"), FLIP_MS + WHIRL.deal),
      setTimeout(() => {
        setWhirling(false)
        setPhase("choose")
      }, FLIP_MS + WHIRL.end),
    ]

    return () => {
      ids.forEach(clearTimeout)
      animations.forEach((animation) => animation.cancel())
    }
  }, [ whirl, play ])

  useEffect(() => {
    if (phase !== "result") return

    const ids = [
      setTimeout(() => setOthersUp(true), OTHERS_AFTER_MS),
      setTimeout(() => setIsZoomed(true), ZOOM_AFTER_MS),
      setTimeout(() => setHasLanded(true), ZOOM_AFTER_MS + ZOOM_MS),
    ]

    return () => ids.forEach(clearTimeout)
  }, [ phase ])

  function handleShuffle() {
    const to = shuffled(places)

    setError(null)

    if (reducedMotion) {
      setPlaces(to)
      setPhase("choose")

      return
    }

    setPhase("shuffle")
    setWhirl({ from: places, to })
  }

  function handleClose() {
    if (!busy) onClose()
  }

  function handleBackdropClick(e: React.MouseEvent) {
    // Cards are shuffled and waiting: a stray tap must not throw that away.
    if (phase === "choose" || (e.target as Element).closest("button")) return

    // A tap that just misses a card is not a wish to leave.
    const nearCard = [ ...e.currentTarget.querySelectorAll("[data-card]") ].some((card) => {
      const box = card.getBoundingClientRect()

      return e.clientX > box.left - CARD_MARGIN && e.clientX < box.right + CARD_MARGIN && e.clientY > box.top - CARD_MARGIN && e.clientY < box.bottom + CARD_MARGIN
    })

    if (!nearCard) handleClose()
  }

  async function handleChoose(index: number) {
    if (phase !== "choose") return

    const hand = handRef.current
    const card = hand?.querySelector<HTMLElement>("[data-card]")

    // Smaller where the screen has no room for it.
    if (hand && card) setBig(Math.max(1.2, Math.min(PICKED, hand.clientHeight / card.offsetHeight - PICKED_ROOM)))

    play("pull-select")
    setChosen(index)
    setPhase("picking")

    const { response } = await echoPick(echo.id, places[index])
    const picked = response?.payload

    if (!picked) {
      setError(response?.error?.message ?? "Something went wrong. Please try again.")
      setClosed(CLOSED_CODES.includes(response?.error?.code ?? ""))
      setChosen(null)
      setPhase("look")
      await onPicked()

      return
    }

    // The API drew the card, so it goes where the player tapped and the rest fill in around it.
    const rest = [ ...echo.cards ]
    const [ won ] = rest.splice(rest.findIndex((card) => card.card_id === picked.card.card_id), 1)
    const others = shuffled(rest)

    setFaces(echo.cards.map((_, i) => i === index ? won : others.pop()!))
    setResult(picked)
    setCoin(picked.coin)
    setPhase("result")
    play(`reveal-${won.rarity}`)
    await onPicked()
  }

  const won = result && chosen !== null ? faces[chosen] : null
  // The card shows its event by itself here.
  const picked = result && { ...enrichCard(result.card), event: null }
  const coins = result?.card.coins_gained
  const paid = coins ? `: +${coins} ${coins === 1 ? "coin" : "coins"}` : ""
  const extra = result?.card.is_new
    ? "New card!"
    : result?.card.level_up
      ? `Level up to ${result.card.level_up.new_level}${paid}`
      : coins
        ? `Already at the top level${paid}`
        : null

  return (
    <motion.div
      aria-modal
      animate={{ opacity: 1 }}
      aria-label={"Echo Pick"}
      className={"fixed inset-0 z-[70] flex flex-col items-center bg-black/90 px-[max(1rem,calc(50%-14rem))] pb-[max(2rem,var(--safe-bottom))] pt-[calc(2.5rem+var(--safe-top))] outline-none backdrop-blur-md"}
      exit={{ opacity: 0, pointerEvents: "none" }}
      initial={{ opacity: 0 }}
      ref={dialogRef}
      role={"dialog"}
      tabIndex={-1}
      transition={SLIDE}
      onClick={handleBackdropClick}
      onKeyDown={(e) => e.key === "Escape" && handleClose()}
    >
      <motion.div
        animate={{ y: 0 }}
        className={"flex h-full w-full flex-col items-center"}
        exit={{ y: reducedMotion ? 0 : "100%" }}
        initial={{ y: reducedMotion ? 0 : "12%" }}
        transition={SLIDE}
      >
        <div aria-live={"polite"} className={"min-h-16 text-center"}>
          <h2 className={"text-xl font-bold text-stone-50"}>
            {won ? `You got ${won.name}!` : phase === "choose" ? "Pick a card" : phase === "look" ? echoTitle(echo) : "Good luck"}
          </h2>

          <p className={cn("mt-1 text-[0.9375rem]/5", error ? "text-red-300" : won ? "sr-only" : "text-stone-300")}>
            {error ?? extra ?? (phase === "look" ? `${echo.pack.name}, ends in ${timeLeft(echo.expires_at)}` : phase === "choose" ? "You keep the one you turn over" : "")}
          </p>
        </div>

        {/* One shared 3D space, so cards at the back of the whirl go behind the others. */}
        <div
          className={"relative flex min-h-0 w-full max-w-md flex-1 items-center justify-center transform-3d"}
          ref={handRef}
          style={{ perspective: 900 }}
        >
          {faces.map((card, i) => {
            const isChosen = i === chosen
            const faceUp = phase === "look" || (phase === "result" && (isChosen || othersUp))
            // Gone from the whirl until its turn: a phone can show the far side of a card for a moment, however it is turned.
            const isSecret = whirling || (!faceUp && phase !== "shuffle")
            const { x, y } = isChosen && isZoomed ? { x: 0, y: 0 } : place(places[i], faces.length)

            return (
              <motion.div
                data-card
                animate={{ x: `${x}%`, y: `${y}%`, scale: isChosen ? isZoomed ? big : 1.08 : 1, opacity: chosen === null || isChosen ? 1 : isZoomed ? 0 : othersUp ? 0.7 : 0.45 }}
                className={cn("absolute aspect-[2/3] w-[min(29%,20vh)] transform-3d", isChosen && "z-10")}
                initial={false}
                key={i}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
              >
                {/* Laid out as big as it gets, so it stays sharp */}
                <div className={"absolute left-0 top-0 w-full origin-top-left transform-3d"} style={isChosen ? { width: `${big * 100}%`, transform: `scale(${1 / big})` } : undefined}>
                  <motion.div
                    animate={{ rotateY: faceUp ? 0 : 180 }}
                    className={"relative aspect-[2/3]"}
                    initial={false}
                    style={{ transformStyle: "preserve-3d" }}
                    transition={{ duration: reducedMotion ? 0 : 0.45, ease: "easeInOut" }}
                  >
                    <div className={"pointer-events-none absolute inset-0 [backface-visibility:hidden]"}>
                      {/* The whirl shows both sides, and neither the face nor its glow may give a card away. */}
                      <div className={cn(isSecret && "invisible")}>
                        <EchoCard card={card} still={!isChosen} />
                      </div>

                      {isSecret && <CardBack />}
                    </div>

                    <button
                      aria-label={`Card ${places[i] + 1}`}
                      className={"absolute inset-0 [backface-visibility:hidden]"}
                      disabled={phase !== "choose"}
                      style={{ transform: "rotateY(180deg)" }}
                      tabIndex={phase === "choose" ? 0 : -1}
                      type={"button"}
                      onClick={() => handleChoose(i)}
                    >
                      <CardBack />
                    </button>
                  </motion.div>

                  {isChosen && picked && hasLanded && (
                    <div className={"pointer-events-none absolute inset-0"}>
                      <CardCover hasLanded card={picked} />

                      <LevelLadder
                        isFast
                        delay={CLIMBS_AFTER}
                        from={picked.level_up?.old_level ?? (picked.coins_gained ? MAX_CARD_LEVEL : 0)}
                        to={picked.level_up?.new_level ?? (picked.coins_gained ? MAX_CARD_LEVEL : 1)}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>

        <div className={"flex h-16 w-full max-w-xs shrink-0 items-end"}>
          {phase === "look" && !closed && (
            tickets > 0 && !echo.is_picked
              ? (
                <GameButton
                  aria-label={"Shuffle and pick for 1 Echo ticket"}
                  className={"w-full text-lg leading-none tabular-nums"}
                  onClick={handleShuffle}
                >
                  1
                  <Image alt={""} className={"h-7 w-7"} draggable={false} height={28} src={"/nav/ticket.svg"} width={28} />
                </GameButton>
              )
              : (
                <p className={"w-full pb-4 text-center text-[0.9375rem]/5 text-stone-300"}>
                  {echo.is_picked ? "You already picked from this pack" : nextTicketAt ? `Your next free ticket comes in ${timeLeft(nextTicketAt)}` : "No Echo ticket left"}
                </p>
              )
          )}

          {(phase === "result" || closed) && <GameButton className={"w-full"} onClick={onClose}>Done</GameButton>}
        </div>
      </motion.div>
    </motion.div>
  )
}
