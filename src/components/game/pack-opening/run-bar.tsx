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

const BUTTON = "glass-island h-12 flex-1 rounded-full text-[0.9375rem]/5 font-semibold text-stone-50 transition-[scale] active:scale-95"

export function RunBar({ run: { at, total, onSkipAll }, onSkipPack }: RunBarProps) {
  const isLast = at === total - 1

  return (
    <>
      <p className={"pointer-events-none fixed inset-x-0 top-[calc(1rem+var(--safe-top))] z-[95] flex h-11 items-center justify-center text-[1.0625rem]/5.5 font-semibold tabular-nums text-stone-50"}>
        Pack {at + 1} of {total}
      </p>

      {(onSkipPack || !isLast) && (
        <div className={"fixed inset-x-0 bottom-[max(1.25rem,var(--safe-bottom))] z-[95] mx-auto flex max-w-[480px] justify-center gap-3 px-4"} onClick={(e) => e.stopPropagation()}>
          {onSkipPack && <button className={BUTTON} type={"button"} onClick={onSkipPack}>Skip pack</button>}
          <button className={BUTTON} type={"button"} onClick={onSkipAll}>Skip all</button>
        </div>
      )}
    </>
  )
}
