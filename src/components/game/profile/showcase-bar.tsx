"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { CardThumb } from "@/components/game/side-panel"
import type { CollectionCardPayload } from "@/lib/api/db/api.profile"
import { cn } from "@/lib/utils"

export type Spots = (string | null)[]

interface ShowcaseBarProps {
  cards:     (CollectionCardPayload | undefined)[]
  spot:      number
  isChanged: boolean
  isSaving:  boolean
  error:     string | null
  /** Set when the player wants to leave with changes that are not saved. */
  isLeaving: boolean
  onSpot:    (spot: number) => void
  onSave:    () => void
  onDiscard: () => void
}

/** The spots on the profile, floating at the bottom. Nothing changes there until Save. */
export function ShowcaseBar({ cards, spot, isChanged, isSaving, error, isLeaving, onSpot, onSave, onDiscard }: ShowcaseBarProps) {
  return (
    <div className={"pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-4 pb-[calc(1rem+var(--safe-bottom))]"}>
      <div className={"glass-panel pointer-events-auto p-3"}>
        {isLeaving && <p className={"mb-3 text-center text-[0.9375rem]/5 font-medium text-stone-100"} role={"alert"}>Save your new favorite cards?</p>}
        {error && <p className={"mb-3 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>{error}</p>}

        <div className={"flex items-center gap-2"}>
          {!isLeaving && cards.map((card, i) => (
            <button
              aria-label={`Spot ${i + 1}, ${card?.name ?? "empty"}`}
              aria-pressed={spot === i}
              className={cn("relative h-16 w-11.5 shrink-0 rounded-xl border-2 transition-[scale] active:scale-95", spot === i ? "border-amber-300" : card ? "border-transparent" : "border-dashed border-white/30")}
              key={i}
              type={"button"}
              onClick={() => onSpot(i)}
            >
              {card
                ? <CardThumb className={"h-full w-full rounded-[inherit]"} src={card.image} />
                : <span className={"text-[1.0625rem]/5.5 font-semibold text-stone-300"}>{i + 1}</span>}
            </button>
          ))}

          {isLeaving && <button className={"glass-island h-12 flex-1 text-[1.0625rem]/5.5 font-semibold text-stone-50 transition-[scale] active:scale-95"} type={"button"} onClick={onDiscard}>Discard</button>}
          <ClaimButton claiming={isSaving} className={cn("h-12 flex-1 text-[1.0625rem]/5.5", !isLeaving && "ml-2")} disabled={!isChanged} onClick={onSave}>Save</ClaimButton>
        </div>
      </div>
    </div>
  )
}
