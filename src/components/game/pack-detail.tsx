"use client"

import { GameLoader } from "@/components/game/game-loader"
import { CardLadder } from "@/components/game/card-ladder"
import { CARD_SHOWS, CARD_SORTS, COUNT_LINE, type CardShow, type CardSort, CollectionSortMenu, DEFAULT_CARD_SORT, OptionGroup } from "@/components/game/collection-sort"
import type { CardEvent } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { GlassSearch } from "@/components/game/glass-search"
import type { CardPrizePayload } from "@/lib/api/db/api.card"
import { type PackCardPayload, packFindOneById } from "@/lib/api/db/api.pack"
import { ArrowLeft } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

// Name order also settles ties, and keeps the cards the player lacks in order at the end.
const byName = (a: PackCardPayload, b: PackCardPayload) => a.name.localeCompare(b.name)
const COMPARE: Partial<Record<CardSort, (a: PackCardPayload, b: PackCardPayload) => number>> = {
  "name desc":        (a, b) => byName(b, a),
  "obtained_at desc": (a, b) => (b.obtained_at ?? "").localeCompare(a.obtained_at ?? "") || byName(a, b),
  "level desc":       (a, b) => (b.level ?? 0) - (a.level ?? 0) || byName(a, b),
}

interface PackDetailProps {
  pack:   { id: string, name: string }
  prizes: CardPrizePayload | null
  rarity: Rarity | null
  onBack: () => void
}

/** Every card of one pack. Give it the pack's id as key, so each pack starts fresh. */
export function PackDetail({ pack, prizes, rarity, onBack }: PackDetailProps) {
  const [ cards, setCards ] = useState<PackCardPayload[] | null>(null)
  const [ search, setSearch ] = useState("")
  const [ sort, setSort ] = useState<CardSort>(DEFAULT_CARD_SORT)
  const [ show, setShow ] = useState<CardShow>("all")
  const [ event, setEvent ] = useState<CardEvent | null>(null)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      const { response } = await packFindOneById(pack.id)

      if (!cancelled) setCards(response?.payload?.cards ?? [])
    })()

    return () => {
      cancelled = true
    }
  }, [ pack.id ])

  // The whole pack is already here, so all of this runs without asking the API again.
  const shown = useMemo(() => {
    const text = search.trim().toLowerCase()

    return (cards ?? [])
      .filter((card) => (
        (!rarity || card.rarity === rarity)
        && (!event || card.event === event)
        && (show === "all" || !!card.is_owned === (show === "owned"))
        && (!text || [ card.name, card.anime?.title, card.tag_name ].some((value) => value?.toLowerCase().includes(text)))
      ))
      .sort(COMPARE[sort] ?? byName)
  }, [ cards, event, rarity, search, show, sort ])

  return (
    <>
      <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 flex items-center gap-2"}>
        <GlassSearch placeholder={"Cards"} value={search} onChange={setSearch} />

        <CollectionSortMenu
          changed={sort !== DEFAULT_CARD_SORT || show !== "all"}
          event={event}
          onEventChange={setEvent}
        >
          <OptionGroup label={"Show"} options={CARD_SHOWS} value={show} onChange={setShow} />
          <OptionGroup label={"Sort by"} options={CARD_SORTS} value={sort} onChange={setSort} />
        </CollectionSortMenu>
      </div>

      {shown.length > 0 && (
        <p className={COUNT_LINE}>
          {show === "all" ? `${shown.filter((card) => card.is_owned).length} of ${shown.length} owned` : `${shown.length} ${show}`}
        </p>
      )}

      {!cards
        ? (
          <div className={"flex flex-col items-center justify-center py-16"}>
            <GameLoader />
            <p className={"mt-2 text-[0.8125rem]/4.5 text-stone-400"}>Loading cards...</p>
          </div>
        )
        : shown.length === 0
          ? <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-400"}>{cards.length > 0 ? "No cards found." : "No cards in this pack."}</p>
          : (
            <div className={"grid grid-cols-3 gap-x-3 gap-y-6 small:grid-cols-2"}>
              {shown.map((card) => (
                <GameCard
                  anime={card.anime?.title}
                  aside={<CardLadder cardId={card.id} level={card.level} prizes={prizes} rarity={card.rarity as Rarity} />}
                  event={card.event}
                  image={card.image}
                  key={card.id}
                  level={card.level}
                  missing={!card.is_owned}
                  name={card.name}
                  rarity={card.rarity as Rarity}
                  tag={card.tag_name ?? undefined}
                />
              ))}
            </div>
          )}

      {/* Between the rail and the missions button: on short phones the rail reaches down this far */}
      <div className={"pointer-events-none fixed bottom-[calc(5rem+max(0.75rem,var(--safe-bottom)))] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 pl-20 pr-24 small:bottom-[calc(4.25rem+max(0.75rem,var(--safe-bottom)))] small:pr-22"}>
        <button
          aria-label={`Back from ${pack.name}`}
          className={"glass-island pointer-events-auto flex h-12 w-full items-center gap-2 p-1 pr-4 small:gap-1 small:pr-2 text-stone-50 transition-[scale] duration-200 active:scale-95"}
          type={"button"}
          onClick={onBack}
        >
          <span className={"glass-island-thumb flex h-full w-10 shrink-0 items-center justify-center rounded-full"}>
            <ArrowLeft className={"h-4 w-4"} />
          </span>

          <h2 className={"line-clamp-2 min-w-0 flex-1 text-balance text-center text-[0.8125rem]/4.5 font-semibold"}>{pack.name}</h2>
        </button>
      </div>
    </>
  )
}
