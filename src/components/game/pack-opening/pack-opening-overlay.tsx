"use client"

import { GameLoader } from "@/components/game/game-loader"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { AnimatePresence, motion } from "framer-motion"
import { useCallback, useEffect, useRef, useState } from "react"
import { CardReveal } from "./card-reveal"
import { MuteButton } from "./mute-button"
import { PullSummary } from "./pull-summary"
import { type PackRun, RunBar } from "./run-bar"
import type { EnrichedPulledCard, PackOpeningState } from "./use-pack-opening"

const SKIP_FAN_DELAY_MS = 120

interface PackOpeningOverlayProps {
  state:       PackOpeningState
  /** Set while more than one pack is being opened. */
  run?:        PackRun
  /** Every pack of the run, once it is over. */
  allPacks?:   EnrichedPulledCard[][]
  onTapReveal: () => void
  onClose:     () => void
}

export function PackOpeningOverlay({ state, run, allPacks, onTapReveal, onClose }: PackOpeningOverlayProps) {
  const { play } = useGameSound()
  const exitDirRef = useRef<"left" | "right" | "up">("right")
  const [ skipping, setSkipping ] = useState(false)
  const handleAdvance = useCallback((dir?: "left" | "right") => {
    exitDirRef.current = dir ?? "right"
    onTapReveal()
  }, [ onTapReveal ])
  // Local skip handler — starts fan-out instead of jumping to summary
  const handleSkipAll = useCallback(() => {
    exitDirRef.current = "up"
    setSkipping(true)
    onTapReveal()
  }, [ onTapReveal ])

  // Auto-advance remaining cards during skip fan-out
  useEffect(() => {
    if (!skipping) return

    // Once we leave revealing phase (last TAP_REVEAL transitions to summary), stop
    if (state.phase !== "revealing") {
      setSkipping(false)

      return
    }

    const timer = setTimeout(() => {
      exitDirRef.current = "up"
      play("card-skip")
      onTapReveal()
    }, SKIP_FAN_DELAY_MS)

    return () => clearTimeout(timer)
  }, [ skipping, state.currentRevealIdx, state.phase, onTapReveal, play ])

  const isOpen = state.phase !== "idle"
  const isUp = exitDirRef.current === "up"

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          animate={{ opacity: 1 }}
          className={"fixed inset-0 z-[70] bg-black/95"}
          exit={{ opacity: 0 }}
          initial={{ opacity: state.phase === "loading" ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <MuteButton />

          {/* Loading state */}
          {state.phase === "loading" && (
            <div className={"flex h-full flex-col items-center justify-center gap-3"}>
              <GameLoader size={56} />
              <p className={"text-[0.9375rem]/5 text-stone-400"}>Opening pack...</p>
            </div>
          )}

          {/* Error state */}
          {state.phase === "error" && (
            <div className={"flex h-full flex-col items-center justify-center gap-4"}>
              <p className={"text-[0.9375rem]/5 text-red-400"}>{state.error}</p>

              <button
                className={"rounded-full bg-stone-800 h-11 px-5 text-[0.9375rem]/5 text-stone-300 transition-colors hover:bg-stone-700"}
                type={"button"}
                onClick={onClose}
              >
                Close
              </button>
            </div>
          )}

          {/* Card reveal phase */}
          <AnimatePresence mode={"popLayout"}>
            {state.phase === "revealing" && state.pulledCards[state.currentRevealIdx] && (
              <motion.div
                animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                className={"absolute inset-0"}
                exit={{
                  x:       isUp ? 0 : exitDirRef.current === "left" ? -80 : 80,
                  y:       isUp ? -300 : 0,
                  scale:   isUp ? 0.8 : 1,
                  opacity: 0,
                }}
                key={`${state.currentRevealIdx}-${state.pulledCards[state.currentRevealIdx].card_id}`}
                transition={{ duration: skipping ? 0.2 : 0.12, ease: "easeOut" }}
              >
                <CardReveal
                  card={state.pulledCards[state.currentRevealIdx]}
                  index={state.currentRevealIdx}
                  nextCardRarity={state.pulledCards[state.currentRevealIdx + 1]?.rarity}
                  total={state.pulledCards.length}
                  onAdvance={handleAdvance}
                  onSkipAll={handleSkipAll}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Summary phase */}
          {state.phase === "summary" && (
            <PullSummary
              hasBar={!!run && run.at < run.total - 1}
              key={allPacks ? "all" : "pack"}
              packs={allPacks ?? [ state.pulledCards ]}
              onClose={onClose}
            />
          )}

          {run && <RunBar run={run} onSkipPack={state.phase === "revealing" ? handleSkipAll : undefined} />}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
