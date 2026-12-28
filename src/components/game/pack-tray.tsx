import { PackCard } from "@/components/game/pack-card"
import type { PackPayload } from "@/lib/api/db/api.pack"

interface PackTrayProps {
  pack:    PackPayload
  onClick: () => void
}

/** A pack of the collection with its name and how many of its cards the player has, all off the art. */
export function PackTray({ pack, onClick }: PackTrayProps) {
  const owned = pack.owned_cards ?? 0
  const total = pack.total_cards
  const isComplete = total > 0 && owned >= total

  return (
    <button
      aria-label={`${pack.name}, ${owned} of ${total} cards`}
      className={"flex min-w-0 flex-col rounded-2xl border border-white/14 bg-white/8 p-3 text-left transition-[scale] duration-150 active:scale-[0.97]"}
      type={"button"}
      onClick={onClick}
    >
      {/* PackCard keeps room under it for its shadow; the tray has its own spacing. */}
      <span className={"block w-full"}>
        <span className={"mb-[calc(-12px-6%)] block"}>
          <PackCard pack={pack} tiltEnabled={false} />
        </span>
      </span>

      <span className={"mt-3 flex min-h-12 w-full flex-1 items-center justify-between gap-1 min-[380px]:gap-1.5"}>
        <span className={"line-clamp-3 min-w-0 text-[0.6875rem] font-semibold leading-snug min-[340px]:text-xs text-stone-50 min-[380px]:text-sm"}>{pack.name}</span>

        <span className={"flex shrink-0 flex-col items-center text-base min-[380px]:text-xl font-bold leading-none tabular-nums"}>
          <span className={isComplete ? "text-emerald-400" : "text-[#8f8781]"}>{owned}</span>
          <span className={"my-0.5 h-0.5 w-5 min-[380px]:w-6 rounded-full bg-white/25"} />
          <span className={"text-stone-50"}>{total}</span>
        </span>
      </span>
    </button>
  )
}
