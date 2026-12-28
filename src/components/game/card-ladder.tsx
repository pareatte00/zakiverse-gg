import { MAX_CARD_LEVEL } from "@/components/game/card-level"
import type { Rarity } from "@/components/game/game-card"
import { LevelLadder } from "@/components/game/pack-opening/level-ladder"
import type { CardPrizePayload } from "@/lib/api/db/api.card"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { Check } from "lucide-react"
import Image from "next/image"

/** Wider than in a pack opening: here it stands still, with the prize on top. */
const STEP = 46

interface CardLadderProps {
  cardId: string
  /** Nothing for a card that is not owned. */
  level?: number | null
  prizes: CardPrizePayload | null
  rarity: Rarity
}

/** Beside an opened card, as in a pack opening: all the gems, with what the top one pays above it. Dark behind, as the grid there has gems too. */
export function CardLadder({ cardId, level, prizes, rarity }: CardLadderProps) {
  const isClaimed = !!level && level >= MAX_CARD_LEVEL && !prizes?.card_ids.includes(cardId)

  return (
    <>
      <i className={"absolute -right-20 left-full top-1/2 h-88 -translate-y-1/2 bg-black/70 blur-xl"} />
      <span className={"sr-only"}>{level ? `Level ${level} of ${MAX_CARD_LEVEL}` : "Not owned"}</span>
      <LevelLadder delay={0} from={level ?? 0} step={STEP} to={level ?? 0} />

      {prizes && (
        <motion.span
          animate={{ opacity: 1, x: "-50%" }}
          className={cn("absolute bottom-[calc(50%+130px)] left-[calc(100%+34px)] flex w-max flex-col items-center gap-0.5 text-[0.8125rem]/4 font-semibold tabular-nums", isClaimed ? "text-emerald-300" : "text-amber-200")}
          initial={{ opacity: 0, x: "-30%" }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          {isClaimed
            ? <Check aria-label={"Claimed"} className={"h-5 w-5"} strokeWidth={3} />
            : <Image alt={"Prize in coins"} height={20} src={"/coin.svg"} width={20} />}

          {prizes.prizes[rarity].toLocaleString("en-US")}
        </motion.span>
      )}
    </>
  )
}
