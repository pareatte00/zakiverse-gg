import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

/** Where a run of packs is, and the ways to get through it faster. */
export interface PackRun {
  at:        number
  total:     number
  onSkipAll: () => void
}

interface RunBarProps {
  run:         PackRun
  /** Left out while the cards of the pack are already on screen. */
  onSkipPack?: () => void
}

/** Small to look at, with the usual room around it to tap. */
const BUTTON = "relative flex h-9 items-center rounded-full border px-4 text-[0.8125rem]/4.5 font-semibold transition-[scale] after:absolute after:-inset-x-2 after:-inset-y-1.5 active:scale-95"
const QUIET = "border-white/14 bg-black/45 text-stone-300"
/** How long Skip all waits for the second tap. */
const ASK_MS = 3000
/** A second tap sooner than this is still the first one, by a nervous thumb. */
const TOO_SOON_MS = 350

export function RunBar({ run: { at, total, onSkipAll }, onSkipPack }: RunBarProps) {
  const left = total - at - 1

  return (
    <>
      <p className={"pointer-events-none fixed inset-x-0 top-[calc(1rem+var(--safe-top))] z-[95] flex h-11 items-center justify-center text-[1.0625rem]/5.5 font-semibold tabular-nums text-stone-50"}>
        Pack {at + 1} of {total}
      </p>

      {/* Far from the thumb and from Skip pack, since it cannot be taken back. The right corner has the sound button */}
      {left > 0 && (
        <div className={"pointer-events-none fixed inset-x-0 top-[calc(1rem+var(--safe-top))] z-[95] mx-auto flex h-11 max-w-[480px] items-center px-4"}>
          <SkipAll key={at} onSkip={onSkipAll} />
        </div>
      )}

      {onSkipPack && (
        <div className={"pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,var(--safe-bottom))] z-[95] flex justify-center"}>
          <button
            className={cn(BUTTON, QUIET, "pointer-events-auto")}
            type={"button"}
            onClick={(e) => {
              e.stopPropagation()
              onSkipPack()
            }}
          >
            Skip pack
          </button>
        </div>
      )}
    </>
  )
}

/** Skips only on a second tap. */
function SkipAll({ onSkip }: { onSkip: () => void }) {
  const [ askedAt, setAskedAt ] = useState<number | null>(null)

  useEffect(() => {
    if (askedAt === null) return

    const id = setTimeout(() => setAskedAt(null), ASK_MS)

    return () => clearTimeout(id)
  }, [ askedAt ])

  return (
    <button
      className={cn(BUTTON, "pointer-events-auto", askedAt === null ? QUIET : "border-amber-300 bg-amber-300 text-stone-950")}
      type={"button"}
      onClick={(e) => {
        e.stopPropagation()

        if (askedAt === null) setAskedAt(e.timeStamp)
        else if (e.timeStamp - askedAt > TOO_SOON_MS) onSkip()
      }}
    >
      <span aria-live={"polite"}>{askedAt === null ? "Skip all" : "Sure?"}</span>
    </button>
  )
}
