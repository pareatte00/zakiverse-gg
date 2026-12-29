"use client"

import type { Rarity } from "@/components/game/game-card"
import { PopIcon, THUMB_SLIDE } from "@/components/game/pop-icon"
import { RedCount } from "@/components/game/red-count"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"
import { cn } from "@/lib/utils"
import { motion, MotionConfig } from "framer-motion"
import { useState } from "react"

export type CollectionTab = "cards" | "packs"

export type PackType = "normal" | "event"

const TABS: Array<{ value: CollectionTab, icon: string, label: string }> = [
  { value: "cards", icon: "/nav/card.svg", label: "Cards" },
  { value: "packs", icon: "/nav/packs.svg", label: "Packs" },
]
const PACK_TYPES: Array<{ value: PackType, icon: string, label: string, tint: string }> = [
  { value: "normal", icon: "/nav/pack-normal.svg", label: "Normal packs", tint: "text-stone-300" },
  { value: "event", icon: "/nav/pack-event.svg", label: "Event packs", tint: "text-pink-400" },
]

interface RailButtonProps {
  /** Leave out for a button that only does something. */
  active?:    boolean
  group:      string
  icon:       string
  label:      string
  thumb?:     string
  /** Things that wait there. */
  count?:     number
  className?: string
  onClick:    () => void
}

export function RailButton({ active, group, icon, label, thumb, count = 0, className, onClick }: RailButtonProps) {
  const [ hops, setHops ] = useState(0)

  return (
    <button
      aria-label={count > 0 ? `${label}, ${count} waiting` : label}
      aria-pressed={active}
      className={cn(
        "relative flex h-12.5 w-11 items-center justify-center rounded-full transition-opacity duration-200",
        // Taller where the screen has room for all seven above the bottom bar.
        "[@media(min-height:700px)]:h-15",
        active === false && "opacity-65 hover:opacity-100",
        className,
      )}
      type={"button"}
      onClick={() => {
        setHops((count) => count + 1)
        onClick()
      }}
    >
      {active && (
        <motion.span
          className={cn("glass-island-thumb absolute inset-0 rounded-full", thumb)}
          layoutId={`collection-rail-${group}`}
          transition={THUMB_SLIDE}
        />
      )}

      <PopIcon className={"h-7.5 w-7.5"} play={hops} src={icon} />
      <RedCount className={"right-0 top-1.5"} count={count} />
    </button>
  )
}

interface CollectionRailProps {
  tab:              CollectionTab
  /** Leave out to hide the cards and packs buttons. */
  onTabChange:      ((tab: CollectionTab) => void) | undefined
  /** Leave out to hide the rarity buttons. */
  onRarityChange:   ((rarity: Rarity) => void) | undefined
  rarity:           Rarity | null
  /** Leave out to hide the pack type buttons. */
  onPackTypeChange: ((type: PackType) => void) | undefined
  packType:         PackType | null
  /** Leave out to hide the button. */
  onCombine?:       () => void
}

/** Floating glass bar on the left of the collection: what to list, and which rarity or kind of pack. */
export function CollectionRail({ tab, onTabChange, rarity, onRarityChange, packType, onPackTypeChange, onCombine }: CollectionRailProps) {
  const { readySets } = useChallenges()

  return (
    <MotionConfig reducedMotion={"user"}>
      {/* layoutRoot: the thumb is measured inside this bar, so page scroll cannot throw it off */}
      <motion.div layoutRoot className={"pointer-events-none fixed left-1/2 top-[calc(5.75rem+var(--safe-top))] z-30 w-full max-w-[480px] -translate-x-1/2 pl-4"}>
        <div className={"glass-island pointer-events-auto flex w-13 flex-col items-center gap-0.5 py-[3px]"}>
          {onTabChange && TABS.map(({ value, icon, label }) => (
            <RailButton
              active={tab === value}
              group={"tab"}
              icon={icon}
              key={value}
              label={label}
              thumb={value === "packs" ? "glass-island-thumb-gold" : undefined}
              onClick={() => onTabChange(value)}
            />
          ))}

          {onRarityChange && (
            <>
              {onTabChange && <div className={"my-1 h-px w-6 bg-white/15"} />}

              {RARITIES.map((r) => (
                <RailButton
                  active={rarity === r}
                  className={RARITY_COLORS[r].text}
                  group={"rarity"}
                  icon={RARITY_COLORS[r].icon}
                  key={r}
                  label={RARITY_COLORS[r].name}
                  thumb={"glass-island-thumb-tint"}
                  onClick={() => onRarityChange(r)}
                />
              ))}
            </>
          )}

          {onPackTypeChange && (
            <>
              <div className={"my-1 h-px w-6 bg-white/15"} />

              {PACK_TYPES.map(({ value, icon, label, tint }) => (
                <RailButton
                  active={packType === value}
                  className={tint}
                  group={"pack-type"}
                  icon={icon}
                  key={value}
                  label={label}
                  thumb={"glass-island-thumb-tint"}
                  onClick={() => onPackTypeChange(value)}
                />
              ))}
            </>
          )}
        </div>

        {/* On its own, because it goes somewhere and filters nothing */}
        {onCombine && (
          <div className={"glass-island pointer-events-auto mt-2 flex w-13 flex-col items-center py-[3px]"}>
            <RailButton count={readySets} group={"combine"} icon={"/nav/combine.svg"} label={"Combine cards"} onClick={onCombine} />
          </div>
        )}
      </motion.div>
    </MotionConfig>
  )
}
