import { seriesOf } from "@/components/game/series-tile"
import type { PackPayload } from "@/lib/api/db/api.pack"

/** The series this device had an intro for. The first one was there from the start. */
const KEY = "series-met"
const FIRST = [ "A" ]

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") ?? FIRST
  }
  catch {
    return FIRST
  }
}

const letterOf = (pack: PackPayload) => pack.event ? null : seriesOf(pack.pool_name ?? "")

/** The letters of the series among these packs that the player has never met, in order. */
export function newSeriesOf(packs: PackPayload[]) {
  const met = read()

  return [ ...new Set(packs.map(letterOf).filter((letter) => letter !== null && !met.includes(letter))) ].sort() as string[]
}

/** The packs of a new series stay a secret until the player finds them on Home. */
export function withoutNewSeries(packs: PackPayload[]) {
  const letters = newSeriesOf(packs)

  return packs.filter((pack) => !letters.includes(letterOf(pack) ?? ""))
}

export function meetSeries(letters: string[]) {
  if (letters.length > 0) localStorage.setItem(KEY, JSON.stringify([ ...new Set([ ...read(), ...letters ]) ]))
}

const SHOW = "show-series"

/** Brings a series to the front on Home. */
export const showSeries = (letter: string) => window.dispatchEvent(new CustomEvent(SHOW, { detail: letter }))

export function onShowSeries(show: (letter: string) => void) {
  const listen = (event: Event) => show((event as CustomEvent<string>).detail)

  window.addEventListener(SHOW, listen)

  return () => window.removeEventListener(SHOW, listen)
}
