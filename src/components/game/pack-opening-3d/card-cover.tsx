import { CardLevel, CoinPill, NewPill } from "@/components/game/card-level"
import { EventFrame } from "@/components/game/event-effect"
import { type EnrichedPulledCard, pulledLevel } from "@/components/game/pack-opening/use-pack-opening"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

/** Seconds that the gem and the ladder show the level a card had, before both go up. */
export const CLIMBS_AFTER = 0.25
/** The card darkens toward its name, and the event line with it. */
const NAME_FADE = "linear-gradient(to top, rgba(0,0,0,0.05), rgba(0,0,0,0.25) 16%, #000 35%)"

/** What lies on the model of a card: its event, and once it has landed the gem, NEW and coins. */
export function CardCover({ card, hasLanded }: { card: EnrichedPulledCard, hasLanded: boolean }) {
  const [ hasClimbed, setHasClimbed ] = useState(!card.level_up)
  const { level, isLevelFresh } = pulledLevel(card, hasClimbed)

  useEffect(() => {
    if (!hasLanded) return

    const timer = setTimeout(() => setHasClimbed(true), CLIMBS_AFTER * 1000)

    return () => clearTimeout(timer)
  }, [ hasLanded ])

  return (
    <>
      {card.event && (
        <span className={"absolute inset-0"} style={{ containerType: "inline-size" }}>
          <span className={"absolute inset-[2.5cqw] overflow-hidden rounded-[5.5cqw] corner-round"} style={{ mask: NAME_FADE }}>
            <EventFrame event={card.event} />
          </span>
        </span>
      )}

      {hasLanded && !!level && (
        <span className={cn("absolute inset-0 origin-top-left [--gem-time:0.5s]", !card.is_new && "card-pop")} style={{ containerType: "inline-size" }}>
          <CardLevel isMoving isFresh={isLevelFresh} level={level} />
        </span>
      )}

      {hasLanded && card.is_new && <NewPill isBig />}
      {hasLanded && !!card.coins_gained && <CoinPill isBig coins={card.coins_gained} />}
    </>
  )
}
