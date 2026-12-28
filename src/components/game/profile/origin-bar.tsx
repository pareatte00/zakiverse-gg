import { GameIcon } from "@/components/game/game-icon"
import { ChevronRight } from "lucide-react"

const PANEL = "glass-panel pointer-events-auto flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left"

/** Says where something comes from, floating at the bottom. With onOpen a tap leads there. */
export function OriginBar({ name, text, icon, onOpen }: { name: string, text: string, icon: "star" | "packs", onOpen?: () => void }) {
  const content = (
    <>
      <GameIcon name={icon} size={30} />

      <span className={"min-w-0 flex-1"}>
        <span className={"block text-[0.9375rem]/5 font-semibold text-stone-50"}>{name}</span>
        <span className={"mt-0.5 block text-[0.8125rem]/4.5 text-stone-300"}>{text}</span>
      </span>
    </>
  )

  return (
    <div className={"pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-4 pb-[calc(1rem+var(--safe-bottom))]"} role={"status"}>
      {onOpen
        ? (
          <button className={`${PANEL} transition-[scale] active:scale-98`} type={"button"} onClick={onOpen}>
            {content}
            <ChevronRight aria-hidden className={"h-5 w-5 shrink-0 text-stone-400"} />
          </button>
        )
        : <div className={PANEL}>{content}</div>}
    </div>
  )
}
