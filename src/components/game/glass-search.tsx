import { GameIcon } from "@/components/game/game-icon"
import { X } from "lucide-react"

interface GlassSearchProps {
  placeholder: string
  value:       string
  onChange:    (value: string) => void
}

export function GlassSearch({ placeholder, value, onChange }: GlassSearchProps) {
  return (
    <div className={"glass-island flex h-12 min-w-0 flex-1 items-center"}>
      <GameIcon className={"ml-3.5 mr-2.5"} name={"search"} size={20} />

      <input
        aria-label={placeholder}
        className={"h-full w-full min-w-0 bg-transparent pr-3 text-[0.9375rem]/5 text-stone-50 placeholder:text-stone-400 focus:outline-none"}
        placeholder={placeholder}
        type={"text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />

      {value && (
        <button
          aria-label={"Clear search"}
          className={"flex h-full w-11 shrink-0 items-center justify-center text-stone-300 hover:text-stone-200"}
          type={"button"}
          onClick={() => onChange("")}
        >
          <X className={"h-4 w-4"} />
        </button>
      )}
    </div>
  )
}
