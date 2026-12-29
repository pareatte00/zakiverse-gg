"use client"

import { CoinPill, NewPill } from "@/components/game/card-level"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { cn } from "@/lib/utils"
import { motion, useInView } from "framer-motion"
import { shortNumber } from "@/lib/short-number"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { type EnrichedPulledCard, pulledLevel } from "./use-pack-opening"

const SUMMARY_KEYFRAMES = `
@keyframes summary-glow-epic {
  0%   { box-shadow: 0 0 0px rgba(168,85,247,0); }
  40%  { box-shadow: 0 0 20px rgba(168,85,247,0.7), 0 0 40px rgba(168,85,247,0.3); }
  100% { box-shadow: 0 0 8px rgba(168,85,247,0.2); }
}
@keyframes summary-glow-legendary {
  0%   { box-shadow: 0 0 0px rgba(245,158,11,0); }
  40%  { box-shadow: 0 0 24px rgba(245,158,11,0.8), 0 0 48px rgba(245,158,11,0.3); }
  100% { box-shadow: 0 0 10px rgba(245,158,11,0.25); }
}
@keyframes summary-glow-prismatic {
  0%   { box-shadow: 0 0 0px rgba(165,243,252,0); }
  40%  { box-shadow: 0 0 28px rgba(165,243,252,0.8), 0 0 56px rgba(232,121,249,0.4); }
  100% { box-shadow: 0 0 12px rgba(196,181,253,0.3); }
}
`
const GLOWS: Partial<Record<Rarity, string>> = {
  epic:      "summary-glow-epic 0.5s ease-out both",
  legendary: "summary-glow-legendary 0.6s ease-out both",
  prismatic: "summary-glow-prismatic 0.8s ease-out both",
}
/** The cards first, then what they brought. */
const LAND_MS = 400

/** A card of the summary. What it brought shows a moment after the card: new, a level up, or coins. */
function PulledCard({ card, hasLanded }: { card: EnrichedPulledCard, hasLanded: boolean }) {
  const coins = card.coins_gained

  return (
    <>
      <GameCard
        noModal
        noParticles
        anime={card.anime_title}
        backgroundImage={card.background_image}
        event={card.event}
        image={card.image}
        name={card.name}
        rarity={card.rarity}
        tag={card.tag_name}
        {...pulledLevel(card, hasLanded)}
      />

      {hasLanded && card.is_new && <NewPill />}
      {hasLanded && !!coins && <CoinPill coins={coins} />}
    </>
  )
}

/** The cards of one pack, three and then two, all at once. */
function PackCards({ cards }: { cards: EnrichedPulledCard[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const isSeen = useInView(ref, { once: true, amount: 0.4 })
  const [ hasLanded, setHasLanded ] = useState(false)

  useEffect(() => {
    if (!isSeen) return

    const id = setTimeout(() => setHasLanded(true), LAND_MS)

    return () => clearTimeout(id)
  }, [ isSeen ])

  return (
    <motion.div animate={{ opacity: 1, scale: 1 }} className={"flex w-full flex-wrap justify-center gap-x-3 gap-y-8"} initial={{ opacity: 0, scale: 0.96 }} ref={ref} transition={{ duration: 0.2, ease: "easeOut" }}>
      {cards.map((card, i) => (
        <div className={"relative w-[30%] rounded-[10px] corner-round"} key={`${i}-${card.card_id}`} style={{ animation: isSeen ? GLOWS[card.rarity] : undefined }}>
          <PulledCard card={card} hasLanded={hasLanded} />
        </div>
      ))}
    </motion.div>
  )
}

interface PullSummaryProps {
  packs:   EnrichedPulledCard[][]
  /** Leaves room for the buttons of a run. */
  hasBar?: boolean
  onClose: () => void
}

export function PullSummary({ packs, hasBar, onClose }: PullSummaryProps) {
  const { play } = useGameSound()
  const cards = packs.flat()
  const newCount = cards.filter((c) => c.is_new).length
  const coins = cards.reduce((sum, card) => sum + (card.coins_gained ?? 0), 0)

  return (
    <div
      className={"relative h-full"}
      onClick={() => {
        play("summary-dismiss")
        onClose()
      }}
    >
      <style>{SUMMARY_KEYFRAMES}</style>

      {/* Over the whole screen with the same room above and below, so the cards are in its middle. During a run they are between its title and buttons. Auto margins: Safari does not know the height here */}
      <div className={"absolute inset-0 isolate flex flex-col overflow-y-auto px-4"}>
        <div className={cn("m-auto flex w-full max-w-md shrink-0 flex-col gap-10", hasBar ? "pb-44 pt-20" : "py-28")}>
          {packs.map((pack, i) => (
            <section key={i}>
              {packs.length > 1 && <h3 className={"pb-5 text-center text-[1.0625rem]/5.5 font-semibold text-stone-50"}>Pack {i + 1}</h3>}
              <PackCards cards={pack} />
            </section>
          ))}
        </div>
      </div>

      <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center bg-gradient-to-t from-black via-black/80 via-70% to-transparent pt-8", hasBar && "pb-16")}>
        {/* Stats */}
        {(newCount > 0 || coins > 0) && (
          <motion.p
            animate={{ opacity: 1 }}
            className={"flex shrink-0 items-center gap-4 pt-3 text-[0.9375rem]/5 font-semibold"}
            initial={{ opacity: 0 }}
            transition={{ delay: 0.3 }}
          >
            {newCount > 0 && <span className={"text-emerald-400"}>{newCount} new {newCount === 1 ? "card" : "cards"}!</span>}

            {coins > 0 && (
              <span className={"flex items-center gap-1.5 text-amber-300"}>
                <Image alt={"Coins"} height={20} src={"/coin.svg"} width={20} />
                {`+${shortNumber(coins)}`}
              </span>
            )}
          </motion.p>
        )}

        {/* Tap to dismiss hint */}
        <motion.p
          animate={{ opacity: 1 }}
          className={"shrink-0 pb-[max(2rem,var(--safe-bottom))] pt-4 text-[0.8125rem]/4.5 text-stone-400"}
          initial={{ opacity: 0 }}
          transition={{ delay: 0.4 }}
        >
          Tap anywhere to continue
        </motion.p>
      </div>
    </div>
  )
}
