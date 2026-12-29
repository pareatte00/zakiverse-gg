"use client"

import { CollectionSortMenu } from "@/components/game/collection-sort"
import { GameIcon } from "@/components/game/game-icon"
import { GlassSearch } from "@/components/game/glass-search"
import { PageShell } from "@/components/game/profile/page-shell"
import type { SetPayload } from "@/lib/api/db/api.challenge"
import { cn } from "@/lib/utils"
import { ChevronRight } from "lucide-react"
import { useState } from "react"

const VIEWS = [ "Not solved", "Solved" ] as const

interface CombineSetsProps {
  sets:     SetPayload[]
  onBack:   () => void
  onChoose: (code: string) => void
}

/** The challenges that take cards, by anime. A tap on one that is not solved goes on to choosing its cards. */
export function CombineSets({ sets, onBack, onChoose }: CombineSetsProps) {
  const [ view, setView ] = useState<typeof VIEWS[number]>("Not solved")
  const [ search, setSearch ] = useState("")
  const [ anime, setAnime ] = useState<string | null>(null)
  const animes = [ ...new Set(sets.flatMap((set) => set.anime?.title ?? [])) ].sort()
  const solved = sets.filter((set) => set.is_solved).length
  const has = (text?: string) => !!text?.toLowerCase().includes(search.trim().toLowerCase())
  const shown = sets.filter((set) => set.is_solved === (view === "Solved") && (!anime || set.anime?.title === anime) && (!search.trim() || has(set.title) || has(set.anime?.title)))
  const groups = [ ...new Set(shown.map((set) => set.anime?.title)) ]

  return (
    <PageShell
      title={"Challenges"}
      trailing={(
        <span className={"pr-2 text-[1.0625rem]/5.5 font-semibold tabular-nums text-stone-50"}>
          {solved}
          <span className={"text-stone-400"}>{` / ${sets.length}`}</span>
        </span>
      )}
      onBack={onBack}
    >
      <div className={"px-4 py-3"}>
        <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 mb-4 space-y-2"}>
          <div className={"glass-island flex p-1"}>
            {VIEWS.map((name) => (
              <button aria-pressed={view === name} className={cn("h-11 flex-1 rounded-full border border-transparent text-[0.9375rem]/5 font-semibold text-stone-300", view === name && "glass-island-thumb text-stone-50")} key={name} type={"button"} onClick={() => setView(name)}>{name}</button>
            ))}
          </div>

          <div className={"flex items-center gap-2"}>
            <GlassSearch placeholder={"Name or anime"} value={search} onChange={setSearch} />
            <CollectionSortMenu anime={{ options: animes, value: anime, onChange: setAnime }} />
          </div>
        </div>

        {shown.length === 0 && <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{search || anime ? "Nothing found." : view === "Solved" ? "Nothing solved yet." : "You solved them all."}</p>}

        <div className={"space-y-6"}>
          {groups.map((title) => (
            <section key={title ?? ""}>
              <h3 className={"mb-2.5 text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{title ?? "Across anime"}</h3>

              <ul className={"space-y-2"}>
                {shown.filter((set) => set.anime?.title === title).map((set) => (
                  <li key={set.code}>
                    <button className={"flex min-h-17 w-full items-center gap-3 rounded-2xl bg-white/6 px-3.5 py-3 text-left transition-[scale] duration-150 enabled:active:scale-[0.98]"} disabled={set.is_solved} type={"button"} onClick={() => onChoose(set.code)}>
                      <span className={cn("flex w-11 shrink-0 justify-center", !set.is_solved && "opacity-55 grayscale")}>
                        <GameIcon name={set.gives ?? "star"} size={36} />
                      </span>

                      <span className={"min-w-0 flex-1"}>
                        <span className={"block text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{set.title}</span>
                        <span className={"mt-0.5 block text-[0.8125rem]/4.5 text-stone-300"}>{set.gives ? `Gives a ${set.gives} and a title` : "Gives a title"}</span>
                        {!set.is_solved && <span className={cn("mt-0.5 block text-[0.8125rem]/4.5", set.owned === set.size ? "text-emerald-300" : "text-stone-400")}>{`You have ${set.owned} of its ${set.size} cards`}</span>}
                      </span>

                      {set.is_solved ? <GameIcon label={"Done"} name={"check"} size={24} /> : <ChevronRight aria-hidden className={"h-5 w-5 shrink-0 text-stone-400"} />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  )
}
