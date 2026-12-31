"use client"

import { GameIcon } from "@/components/game/game-icon"
import { seriesOf, SeriesTile } from "@/components/game/series-tile"
import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { CardSortField, CardSortOrder } from "@/lib/api/db/api.card"
import { packFindAll } from "@/lib/api/db/api.pack"
import { packPoolFindActiveBanners } from "@/lib/api/db/api.pack-pool"
import { useRemote } from "@/lib/hook/use-remote"
import { cn } from "@/lib/utils"
import Image from "next/image"

/** Written as "field direction", the two values the API takes. */
export type CardSort = `${CardSortField} ${CardSortOrder}`

export type CardShow = "all" | "owned" | "missing"

export type PackShow = "all" | "open"

export const DEFAULT_CARD_SORT: CardSort = "name asc"

interface Option<T extends string> {
  value: T
  label: string
}

export const CARD_SORTS: Array<Option<CardSort>> = [
  { value: "name asc", label: "A to Z" },
  { value: "name desc", label: "Z to A" },
  { value: "obtained_at desc", label: "Newest" },
  { value: "level desc", label: "Level" },
]

export const CARD_SHOWS: Array<Option<CardShow>> = [
  { value: "all", label: "All" },
  { value: "owned", label: "Owned" },
  { value: "missing", label: "Missing" },
]

export const PACK_SHOWS: Array<Option<PackShow>> = [
  { value: "all", label: "All" },
  { value: "open", label: "Open now" },
]

/** How many a search found, pinned just under its bar. Below the bar's own dropdown, which opens over it. */
export const COUNT_LINE = "glass-island sticky top-[calc(9.5rem+var(--safe-top))] z-10 ml-auto w-fit px-3 py-1 text-[0.8125rem]/4.5 font-medium tabular-nums text-stone-100"

const ITEM = "py-2.5 text-[0.8125rem]/4.5 text-stone-300 focus:bg-white/10 focus:text-stone-50 data-[state=checked]:text-amber-300"
const LABEL = "px-2 pb-1 pt-2 text-[0.8125rem]/4.5 font-medium text-stone-400"
// One of a row of buttons: the chosen one is a pill, so it needs no dot.
const SEGMENT = "flex-1 justify-center whitespace-nowrap rounded-full px-1 min-h-11 text-[0.8125rem]/4.5 font-medium text-stone-300 focus:bg-white/10 focus:text-stone-50 data-[state=checked]:bg-white/20 data-[state=checked]:text-amber-300 [&>span:first-child]:hidden"

interface OptionGroupProps<T extends string> {
  label:    string
  options:  Array<Option<T>>
  value:    T
  onChange: (value: T) => void
}

export function OptionGroup<T extends string>({ label, options, value, onChange }: OptionGroupProps<T>) {
  return (
    <>
      <DropdownMenuLabel className={LABEL}>{label}</DropdownMenuLabel>

      <DropdownMenuRadioGroup className={"mx-1 mb-1.5 flex rounded-full bg-black/30 p-1"} value={value} onValueChange={(next) => onChange(next as T)}>
        {options.map((option) => (
          <DropdownMenuRadioItem className={SEGMENT} key={option.value} value={option.value}>{option.label}</DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>

      <DropdownMenuSeparator className={"bg-white/10"} />
    </>
  )
}

interface AnimeFilter {
  /** Their titles. */
  options:  string[]
  value:    string | null
  onChange: (anime: string | null) => void
}

/** The pool of a series. */
export interface Series {
  id:     string
  letter: string
}

interface SeriesFilter {
  value:    Series | null
  onChange: (series: Series | null) => void
}

interface CollectionSortMenuProps {
  /** The option groups above the events. */
  children?:      React.ReactNode
  /** Leave out for things that have no anime. */
  anime?:         AnimeFilter
  /** Leave out for things that are in no series. */
  series?:        SeriesFilter
  event?:         CardEvent | null
  /** Leave out for things that have no event. */
  onEventChange?: (event: CardEvent | null) => void
  /** Marks the button while a filter or sort is on. */
  changed?:       boolean
}

export function CollectionSortMenu({ children, anime, series, event = null, onEventChange, changed }: CollectionSortMenuProps) {
  // Only events that have opened, so the list does not give away what is coming.
  const { data: packs } = useRemote("event-packs", () => packFindAll({ page: 1, page_size: 100, is_event: true }))
  const events = (Object.keys(EVENTS) as CardEvent[]).filter((key) => packs?.some((pack) => pack.event === key))
  const { data: pools } = useRemote("series", () => packPoolFindActiveBanners())
  const allSeries = (pools ?? []).flatMap((pool): Series[] => {
    const letter = seriesOf(pool.name)

    return letter ? [ { id: pool.id, letter } ] : []
  }).sort((a, b) => a.letter.localeCompare(b.letter))
  const hasSeries = !!series && allSeries.length > 1
  const hasEvents = !!onEventChange && events.length > 0
  const hasAnime = !!anime && anime.options.length > 0

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={"Sort and filter"}
        className={"glass-island relative flex h-12 w-12 shrink-0 items-center justify-center text-stone-200 outline-none transition-[scale] duration-200 active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-400/60"}
      >
        <GameIcon name={"sort"} size={24} />
        {(changed || event !== null || !!anime?.value || !!series?.value) && <span className={"absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-amber-400"} />}
      </DropdownMenuTrigger>

      <DropdownMenuContent align={"end"} className={"glass-panel w-80 max-w-[calc(100vw-2rem)] p-1.5 [&>[role=separator]:last-child]:hidden"} sideOffset={8}>
        {children}
        {hasSeries && <DropdownMenuLabel className={LABEL}>Series</DropdownMenuLabel>}

        {hasSeries && (
          <div className={"mb-1.5 flex flex-wrap gap-1 px-1"}>
            {allSeries.map((item) => {
              const isChosen = series.value?.id === item.id

              return (
                // Tapping the chosen series again clears it.
                <DropdownMenuCheckboxItem
                  aria-label={`Series ${item.letter}`}
                  checked={isChosen}
                  className={"size-12 justify-center rounded-2xl p-0 ring-inset focus:bg-white/10 data-[state=checked]:bg-amber-400/15 data-[state=checked]:ring-2 data-[state=checked]:ring-amber-300 [&>span:first-child]:hidden"}
                  key={item.id}
                  onCheckedChange={(checked) => series.onChange(checked ? item : null)}
                >
                  <SeriesTile series={item.letter} />
                </DropdownMenuCheckboxItem>
              )
            })}
          </div>
        )}

        {hasSeries && hasEvents && <DropdownMenuSeparator className={"bg-white/10"} />}
        {hasEvents && <DropdownMenuLabel className={LABEL}>Event</DropdownMenuLabel>}

        {hasEvents && (
          <div className={"grid grid-cols-2 gap-1"}>
            {events.map((key) => {
              return (
              // Tapping the chosen event again clears it.
                <DropdownMenuCheckboxItem
                  checked={event === key}
                  className={cn(ITEM, "min-h-11 gap-2 px-2 py-1.5 leading-tight data-[state=checked]:bg-amber-400/15 [&>span:first-child]:hidden")}
                  key={key}
                  onCheckedChange={(checked) => onEventChange(checked ? key : null)}
                >
                  <Image alt={""} className={"h-7 w-7 shrink-0"} draggable={false} height={28} src={`/event/${key}.svg`} width={28} />
                  {EVENTS[key].label}
                </DropdownMenuCheckboxItem>
              )
            })}
          </div>
        )}

        {hasEvents && hasAnime && <DropdownMenuSeparator className={"bg-white/10"} />}
        {hasAnime && <DropdownMenuLabel className={LABEL}>Anime</DropdownMenuLabel>}

        {hasAnime && anime.options.map((title) => (
          // Tapping the chosen anime again clears it.
          <DropdownMenuCheckboxItem
            checked={anime.value === title}
            className={cn(ITEM, "min-h-11 px-3 py-1.5 leading-tight data-[state=checked]:bg-amber-400/15 [&>span:first-child]:hidden")}
            key={title}
            onCheckedChange={(checked) => anime.onChange(checked ? title : null)}
          >
            {title}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
