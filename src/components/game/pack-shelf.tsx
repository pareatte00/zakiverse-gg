"use client"

import { GameLoader } from "@/components/game/game-loader"
import { GameIcon } from "@/components/game/game-icon"
import { PackInfoPanel } from "@/components/game/pack-info-panel"
import { calcPackWidth, PackInspectOverlay } from "@/components/game/pack-inspect-overlay"
import { hasWebGL, LazyPackOpening3D, preparePack, reportLostOpening, watchOpening } from "@/components/game/pack-opening-3d"
import { PackOpeningOverlay } from "@/components/game/pack-opening/pack-opening-overlay"
import type { EnrichedPulledCard } from "@/components/game/pack-opening/use-pack-opening"
import { usePackOpening } from "@/components/game/pack-opening/use-pack-opening"
import { EventIcon } from "@/components/game/event-icon"
import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import { SeriesDeck } from "@/components/game/series-deck"
import { SeriesPanel } from "@/components/game/series-panel"
import { SeriesTile, seriesOf } from "@/components/game/series-tile"
import { onShowSeries, withoutNewSeries } from "@/lib/series-met"
import { useInbox } from "@/components/provider/InboxProvider"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { packFindOneById } from "@/lib/api/db/api.pack"
import type { PackPoolPackItem, PackPoolPayload } from "@/lib/api/db/api.pack-pool"
import { packPoolFindActiveBanners } from "@/lib/api/db/api.pack-pool"
import { useMayInterrupt, useQuiet } from "@/lib/hook/use-quiet"
import { useSwipeCode } from "@/lib/hook/use-swipe-code"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { timeLeft } from "@/lib/time-left"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

const MAX_WIDTH = 270
const MIN_WIDTH = 120
/** Room for the round buttons, left and right together. */
const BESIDE = 170
/** Never more than this, however many packs there are. */
const MAX_DASHES = 7
const DASH_GAP = 6
/** A dash and its gap. The white one is as long as two of them. */
const DASH_STEP = 16
/** The dashes above the pack, with the gap under them. */
const DASHES_HEIGHT = 20
/** Kept free under the pack on a low screen, so the next series is not all behind the bottom bar. */
const NEXT_HEIGHT = 48
/** The same above the pack, unless that makes it too small. */
const ABOVE_HEIGHT = 40
const MIN_WITH_ABOVE = 130
/** How much taller than wide a pack is, with room to tilt. */
const PACK_SHAPE = 2
/** As big as fits, so the page never has to scroll. */
const fitWidth = ({ width, height }: { width: number, height: number }) => Math.round(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, width - BESIDE, (height - DASHES_HEIGHT) / PACK_SHAPE)))
const DAY_MS = 86_400_000
/** How often to look for the next packs once their time has come. */
const REFRESH_MS = 15_000
/** How often to wait for the news about new packs before they are shown without it. */
const MAX_UNTOLD = 4
/** After this many packs without it, the device cannot do 3D. */
const MAX_FAILURES = 2
/** Which packs were turned over is kept on the device. */
const TURNED_KEY = "packs-turned"
/** So long after a series has come, its new packs turn over. */
const TURN_AFTER_MS = 550
const ignore = () => {}
const NONE: string[] = []

function readTurnedOver(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(TURNED_KEY) ?? "{}") as Record<string, string>
  }
  catch {
    return {}
  }
}

/** A pack that can be opened now, and what its pool says about it. */
interface ShelfPack extends PackPoolPackItem {
  /** When it leaves, null while it stays. */
  endsAt:  string | null
  /** When other packs take over, null when these stay. */
  nextAt:  string | null
  closeAt: string | null
  isDaily: boolean
  /** The letter of its series, null outside of one. */
  series:  string | null
}

const earliest = (...dates: Array<string | null>) => dates.filter((date) => date !== null).sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null
const toShelf = (pool: PackPoolPayload): ShelfPack[] => {
  const nextAt = pool.rotation_type === "none" ? null : pool.next_rotation_at

  return (pool.packs ?? []).map((pack) => ({
    ...pack,
    endsAt:  earliest(nextAt, pool.close_at),
    nextAt,
    closeAt: pool.close_at,
    isDaily: pool.rotation_type === "daily",
    series:  seriesOf(pool.name),
  }))
}
const day = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
const hour = (date: string) => new Date(date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "")
/** "at 8 PM" within a day, "on Jan 3 at 8 PM" after that. */
const when = (date: string) => Date.parse(date) - Date.now() < DAY_MS ? `at ${hour(date)}` : `on ${day(date)} at ${hour(date)}`

/** What happens to these packs, and when. */
function plan({ closeAt, endsAt, nextAt }: ShelfPack) {
  if (!endsAt) return "Always open"
  if (endsAt === closeAt) return `Ends ${when(closeAt)}`

  return `New packs ${when(endsAt)}${closeAt && nextAt ? `, until ${day(closeAt)}` : ""}`
}

interface ShelfHeaderProps {
  pack:     ShelfPack
  /** All series to go through, in order. */
  series:   Array<string | null>
  /** To the next series, for who cannot swipe. */
  onNext:   () => void
  /** Not turned over yet, so its name stays a secret too. */
  isSecret: boolean
  /** Shows what is in the series. */
  onInfo?:  () => void
}

/** What this pack is, and how long it stays. The name is never more than one line. */
function ShelfHeader({ pack, series, isSecret, onNext, onInfo }: ShelfHeaderProps) {
  const letter = pack.event ? null : pack.series

  return (
    <div className={"relative mx-4 mt-1 flex h-15.5 shrink-0 items-center gap-2.5"}>
      {!letter && <EventIcon event={pack.event} size={36} />}

      {letter && series.length > 1 && (
        <>
          <span aria-hidden className={"-mr-1 flex shrink-0 flex-col gap-1"}>
            {series.map((item) => <span className={cn("w-1 rounded-full transition-[height,background-color] duration-300", item === letter ? "h-3.5 bg-white" : "h-1.5 bg-white/35")} key={item} />)}
          </span>

          <button className={"sr-only"} type={"button"} onClick={onNext}>Show the next series</button>
        </>
      )}

      {letter && <SeriesTile series={letter} />}

      <div className={"min-w-0 flex-1"}>
        <h2 className={"truncate text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{isSecret ? "Today's packs" : pack.name}</h2>

        <p className={"text-[0.8125rem]/4.5 font-medium text-stone-300 truncate"}>
          {letter && series.length > 1 && <span className={"font-semibold text-stone-50"}>{`Series ${letter} · `}</span>}
          {plan(pack)}
        </p>
      </div>

      {pack.endsAt && <TimeLeft endsAt={pack.endsAt} event={pack.event} />}

      {letter && onInfo && (
        // The whole row is the button, not only its icon
        <button aria-label={`Packs in Series ${letter}`} className={"group -ml-2 -mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full after:absolute after:-inset-x-2 after:inset-y-0"} type={"button"} onClick={onInfo}>
          <Image alt={""} className={"transition-[scale] duration-150 group-active:scale-85"} draggable={false} height={32} src={"/nav/info.svg"} width={32} />
        </button>
      )}
    </div>
  )
}

/** Which of the packs is in the middle. With more packs than dashes, the row slides along with them, and gets smaller towards a side that has more. */
function Dashes({ at, count }: { at: number, count: number }) {
  const shown = Math.min(count, MAX_DASHES)
  const first = Math.max(0, Math.min(count - shown, at - Math.floor(shown / 2)))
  const last = first + shown - 1
  /** 0 for the outermost dash on a side that goes on, 1 for the one next to it. */
  const fromMore = (i: number) => Math.min(first > 0 ? i - first : Infinity, last < count - 1 ? last - i : Infinity)

  return (
    <div aria-label={`Pack ${at + 1} of ${count}`} className={"mx-auto h-1 shrink-0 overflow-hidden"} role={"status"} style={{ width: (shown + 1) * DASH_STEP - DASH_GAP }}>
      <div className={"flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"} style={{ gap: DASH_GAP, transform: `translateX(${-first * DASH_STEP}px)` }}>
        {count > 1 && Array.from({ length: count }, (_, i) => (
          <span
            className={cn("h-full shrink-0 rounded-full bg-white/25 transition-[width,scale,background-color,opacity] duration-300 ease-out motion-reduce:transition-none", i === at && "bg-white", fromMore(i) === 1 && "scale-x-65", fromMore(i) === 0 && "scale-x-40 opacity-70", (i < first || i > last) && "scale-x-0 opacity-0")}
            key={i}
            style={{ width: i === at ? DASH_STEP * 2 - DASH_GAP : DASH_STEP - DASH_GAP }}
          />
        ))}
      </div>
    </div>
  )
}

/** Time left, in the colour of the event. */
function TimeLeft({ endsAt, event }: { endsAt: string, event: CardEvent | null }) {
  const [ , setTick ] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick((tick) => tick + 1), 30_000)

    return () => clearInterval(id)
  }, [])

  return (
    <span
      aria-label={`${timeLeft(endsAt)} left`}
      className={"inline-flex h-7 shrink-0 items-center rounded-full bg-black/45 px-2.5 text-[0.8125rem]/4.5 font-semibold tabular-nums text-stone-50"}
      style={{ boxShadow: `inset 0 0 0 1px ${event ? EVENTS[event].color : "#a8a29e"}88` }}
    >
      {timeLeft(endsAt)}
    </span>
  )
}

/** Every pack that can be opened now, events and normal ones apart, with the opening itself. */
export function PackShelf() {
  const [ stage, setStage ] = useState<{ width: number, height: number } | null>(null)
  const measure = useCallback((box: HTMLDivElement | null) => {
    if (!box) return

    const observer = new ResizeObserver(([ entry ]) => setStage({ width: entry.contentRect.width, height: entry.contentRect.height }))

    observer.observe(box)

    return () => observer.disconnect()
  }, [])
  const [ packs, setPacks ] = useState<ShelfPack[]>([])
  const [ showEvents, setShowEvents ] = useState(false)
  /** Which pack is in the middle, for the events and every turn of the series. */
  const [ places, setPlaces ] = useState<Record<string, number>>({})
  /** Goes on past the last series, which is followed by the first. */
  const [ turn, setTurn ] = useState(0)
  const [ seriesOpen, setSeriesOpen ] = useState(false)
  const [ loading, setLoading ] = useState(true)
  const initialized = useRef(false)
  const { state, startRevealing, tapReveal, close } = usePackOpening()
  const [ inspectPack, setInspectPack ] = useState<PackPayload | null>(null)
  const [ infoPack, setInfoPack ] = useState<PackPayload | null>(null)
  const [ infoOpen, setInfoOpen ] = useState(false)
  const [ infoLoading, setInfoLoading ] = useState(false)
  const { play, muted } = useGameSound()
  const { reload: checkInbox, isIntroDue, introPacks } = useInbox()
  /** What is open by now, until it may be shown. */
  const [ next, setNext ] = useState<ShelfPack[] | null>(null)
  const untold = useRef(0)
  const shownIntro = useRef<PackPayload[] | null>(null)
  const mayInterrupt = useMayInterrupt()
  const { countTo, seeOf, unlock } = useChallenges()
  const handleInfo = useCallback(async (pack: PackPayload) => {
    seeOf("fine_print", 3, pack.id)
    setInfoPack(pack)
    setInfoOpen(true)
    setInfoLoading(true)

    const { response } = await packFindOneById(pack.id)

    if (response?.payload) {
      setInfoPack(response.payload)
    }

    setInfoLoading(false)
  }, [ seeOf ])
  /** Whether this device can show the 3D opening. Unknown until the first pack. */
  const is3D = useRef<boolean | null>(null)
  const failures = useRef(0)
  /** The pack that is opened in 3D. The flat one stays under it until it is on screen. */
  const [ opening, setOpening ] = useState<PackPayload | null>(null)
  const handleInspect = useCallback((pack: PackPayload) => {
    play("pack-select")
    setInspectPack(pack)

    if (is3D.current ??= hasWebGL()) preparePack(pack)
  }, [ play ])

  useEffect(() => {
    if (initialized.current) return

    initialized.current = true

    void (async () => {
      const [ { response } ] = await Promise.all([ packPoolFindActiveBanners(), checkInbox() ])
      const loaded = (response?.payload ?? []).flatMap(toShelf)

      setPacks(loaded)
      setShowEvents(loaded.length > 0 && loaded.every((pack) => pack.event))
      setLoading(false)
    })()
  }, [ checkInbox ])

  // The next packs come by themselves, but never under a pack that is being opened.
  const isBusy = !!inspectPack || !!opening || infoOpen || seriesOpen || state.phase !== "idle"

  useEffect(() => {
    if (isBusy || !packs.some((pack) => pack.endsAt)) return

    const load = async () => {
      if (document.hidden || !packs.some((pack) => pack.endsAt && Date.parse(pack.endsAt) <= Date.now())) return

      const { response } = await packPoolFindActiveBanners()

      if (!response?.payload) return

      const list = response.payload.flatMap(toShelf)
      // Their intro comes first, so it has to be known before they are shown. The server opens them a moment before it tells.
      const told = (await checkInbox())?.flatMap((message) => message.packs) ?? []
      const isUntold = list.some((pack) => !pack.is_announced && ![ ...packs, ...told ].some((known) => known.id === pack.id))

      if (isUntold && untold.current++ < MAX_UNTOLD) return

      untold.current = 0
      setNext(list)
    }
    const id = setInterval(load, REFRESH_MS)

    document.addEventListener("visibilitychange", load)

    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", load)
    }
  }, [ checkInbox, isBusy, packs ])

  // An intro can bring packs while the others stay, when an event opens for example.
  useEffect(() => {
    if (loading || !introPacks || shownIntro.current === introPacks) return

    shownIntro.current = introPacks
    if (introPacks.every((pack) => packs.some((known) => known.id === pack.id))) return

    void packPoolFindActiveBanners().then(({ response }) => response?.payload && setNext(response.payload.flatMap(toShelf))).catch(() => null)
  }, [ introPacks, loading, packs ])

  // The new packs change places with the old ones behind their intro, never before it.
  useLayoutEffect(() => {
    if (!next || isIntroDue || isBusy) return

    setPacks(next)
    setNext(null)
  }, [ next, isIntroDue, isBusy ])

  const allSeries = useMemo(() => [ ...new Set(packs.filter((pack) => !pack.event).map((pack) => pack.series)) ], [ packs ])

  useEffect(() => onShowSeries((letter) => {
    if (!allSeries.includes(letter)) return

    setShowEvents(false)
    setTurn(allSeries.indexOf(letter))
  }), [ allSeries ])

  const series = allSeries.length > 0 ? allSeries[(turn % allSeries.length + allSeries.length) % allSeries.length] : null
  const shown = useMemo(() => packs.filter((pack) => !!pack.event === showEvents && (showEvents || pack.series === series)), [ packs, series, showEvents ])
  const canSwipe = !showEvents && allSeries.length > 1
  const hasAbove = canSwipe && !!stage && (stage.height - DASHES_HEIGHT - NEXT_HEIGHT - ABOVE_HEIGHT) / PACK_SHAPE >= MIN_WITH_ABOVE
  const packWidth = stage && fitWidth({ width: stage.width, height: stage.height - (canSwipe ? NEXT_HEIGHT : 0) - (hasAbove ? ABOVE_HEIGHT : 0) })
  /** The packs this player has seen since they came, with the time they leave. Null until it is known. */
  const [ turnedOver, setTurnedOver ] = useState<Record<string, string> | null>(null)

  useEffect(() => {
    setTurnedOver(readTurnedOver())
  }, [])

  /** The ids of the packs in a series that have not turned over since they came. */
  const secretsOf = useCallback((letter: string | null) => letter
    ? packs.filter((item) => !item.event && item.series === letter && item.isDaily && item.nextAt && turnedOver?.[item.id] !== item.nextAt).map((item) => item.id)
    : [], [ packs, turnedOver ])
  /** From now on these are no secret, until they leave and come back. */
  const turnOver = useCallback((ids: string[]) => setTurnedOver((all) => {
    // The ones that left long ago are forgotten
    const kept = Object.entries(all ?? {}).filter(([ , round ]) => Date.parse(round) > Date.now() - DAY_MS)
    const added = packs.flatMap((item) => ids.includes(item.id) && item.nextAt ? [ [ item.id, item.nextAt ] ] : [])
    const known = Object.fromEntries([ ...kept, ...added ]) as Record<string, string>

    localStorage.setItem(TURNED_KEY, JSON.stringify(known))

    return known
  }), [ packs ])

  // The intro has shown these already.
  useEffect(() => {
    if (introPacks) turnOver(withoutNewSeries(introPacks).map((item) => item.id))
  }, [ introPacks, turnOver ])

  const rows = useMemo(() => (canSwipe ? allSeries : [ showEvents ? null : series ]).map((letter) => ({
    series:  letter,
    secrets: secretsOf(letter),
    packs:   canSwipe ? packs.filter((item) => !item.event && item.series === letter) : shown,
  })), [ allSeries, canSwipe, packs, secretsOf, series, showEvents, shown ])
  const secrets = rows.find((row) => row.series === series)?.secrets ?? NONE
  const isWaiting = secrets.length > 0
  const isQuiet = !!turnedOver && mayInterrupt && !isBusy && !isIntroDue && !introPacks

  // The packs of a series turn over a moment after it has come to its place, and only when nothing is in front of them.
  useEffect(() => {
    if (!isWaiting || !isQuiet) return

    const id = setInterval(() => {
      if (document.hidden || document.querySelector("[role=dialog]")) return

      turnOver(secrets)
      play("card-appear")
    }, TURN_AFTER_MS)

    return () => clearInterval(id)
  }, [ isQuiet, isWaiting, play, secrets, turnOver ])

  const place = showEvents ? "events" : String(canSwipe ? turn : 0)
  const pack = shown[places[place] ?? 0] ?? shown[0]
  const handlePlace = useCallback((slot: number, at: number) => setPlaces((all) => {
    const key = showEvents ? "events" : String(slot)

    return all[key] === at ? all : { ...all, [key]: at }
  }), [ showEvents ])
  const handleTurn = useCallback((to: number) => {
    setTurn(to)
    play("card-swipe")
  }, [ play ])
  const lastOpenedPackRef = useRef<PackPayload | null>(null)
  const [ returningFromOpen, setReturningFromOpen ] = useState(false)
  const [ run, setRun ] = useState<{ packs: EnrichedPulledCard[][], at: number, isOver: boolean } | null>(null)
  const handlePulled = useCallback((packs: EnrichedPulledCard[][]) => {
    if (muted) packs.forEach(() => countTo("silent", 10))

    setRun({ packs, at: 0, isOver: false })
    if (is3D.current) setOpening(inspectPack)
  }, [ countTo, inspectPack, muted ])
  /** From the torn pack to its cards, one by one or all together. */
  const showCards = useCallback((isSkipped: boolean) => {
    const opened = inspectPack ?? opening

    if (!opened || !run) return

    lastOpenedPackRef.current = opened
    setInspectPack(null)
    setOpening(null)
    startRevealing(opened.id, opened.name, opened.image, run.packs[run.at], isSkipped)
  }, [ inspectPack, opening, run, startRevealing ])
  const handleOpened = useCallback(() => showCards(false), [ showCards ])
  // Must stay the same function: the overlay starts over when it changes, also halfway through an opening.
  const handleEntryDone = useCallback(() => setReturningFromOpen(false), [])
  const handleClose = useCallback(() => {
    close()
    setRun(null)

    if (lastOpenedPackRef.current) {
      const pack = lastOpenedPackRef.current

      lastOpenedPackRef.current = null

      setTimeout(() => {
        setReturningFromOpen(true)
        setInspectPack(pack)
      }, 350)
    }
  }, [ close ])
  const isRun = !!run && run.packs.length > 1 && !run.isOver
  const handleSkipAll = () => {
    if (!run) return

    setRun({ ...run, isOver: true })
    const opened = inspectPack ?? opening ?? lastOpenedPackRef.current

    if (!opened) return

    lastOpenedPackRef.current = opened
    setInspectPack(null)
    setOpening(null)
    startRevealing(opened.id, opened.name, opened.image, run.packs.flat(), true)
  }
  /** After the cards of a pack comes the next one, and after the last all of them. */
  const handleContinue = () => {
    if (!isRun || !run) {
      handleClose()
    }
    else if (run.at === run.packs.length - 1) {
      setRun({ ...run, isOver: true })
    }
    else {
      setRun({ ...run, at: run.at + 1 })
      close()
      setInspectPack(lastOpenedPackRef.current)
      if (is3D.current) setOpening(lastOpenedPackRef.current)
    }
  }
  const runBar = isRun ? { at: run.at, total: run.packs.length, onSkipAll: handleSkipAll } : undefined
  const isOpening = opening !== null || state.phase !== "idle"

  useEffect(reportLostOpening, [])
  useEffect(() => isOpening ? watchOpening() : undefined, [ isOpening ])

  useQuiet(inspectPack !== null || opening !== null || state.phase !== "idle")
  useSwipeCode(() => unlock("code"))

  // Scroll lock when inspect overlay is open
  useEffect(() => {
    if (inspectPack || opening) {
      document.body.style.overflow = "hidden"
    }
    else {
      document.body.style.overflow = ""
    }

    return () => {
      document.body.style.overflow = ""
    }
  }, [ inspectPack, opening ])

  if (loading) {
    return (
      <div className={"flex flex-col items-center justify-center py-20"}>
        <GameLoader size={44} />
        <p className={"mt-3 text-[0.9375rem]/5 text-stone-400"}>Loading packs...</p>
      </div>
    )
  }

  if (packs.length === 0) {
    return (
      <div className={"flex flex-col items-center justify-center py-20"}>
        <GameIcon name={"pack-normal"} size={56} />
        <p className={"mt-3 text-[0.9375rem]/5 text-stone-400"}>No packs available right now.</p>
        <p className={"mt-1 text-[0.8125rem]/4.5 text-stone-400"}>Check back soon!</p>
      </div>
    )
  }

  return (
    <>
      <section aria-label={"Packs"} className={"pack-page flex flex-col pt-2"}>
        <div className={"mx-4 flex shrink-0 rounded-full bg-black/35 p-1"}>
          {[ false, true ].map((value) => (
            <button
              aria-pressed={showEvents === value}
              className={cn("flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-transparent text-[0.9375rem]/5 font-semibold text-stone-300", showEvents === value && "glass-island-thumb text-stone-50")}
              key={String(value)}
              type={"button"}
              onClick={() => setShowEvents(value)}
            >
              {value ? <EventIcon event={packs.find((item) => item.event)?.event ?? "new_year"} size={24} /> : <EventIcon size={24} />}
              {value ? "Events" : "Packs"}
            </button>
          ))}
        </div>

        {pack
          ? (
            <>
              <ShelfHeader isSecret={secrets.includes(pack.id)} pack={pack} series={allSeries} onInfo={isWaiting ? ignore : () => setSeriesOpen(true)} onNext={() => handleTurn(turn + 1)} />

              <div className={"relative mb-7 mt-1 min-h-0 flex-1"} ref={measure}>
                <Dashes at={shown.indexOf(pack)} count={shown.length} />

                {/* From the dashes down to the edge of the screen, so a series can come and go without making the page longer. The packs are a little above the middle of what is left. The room below keeps the ones at the sides clear of Echo Pick and Missions */}
                <div className={cn("pointer-events-none absolute inset-x-0 bottom-[calc(-1.75rem-var(--under))] top-1 flex flex-col overflow-hidden pb-[calc(1.75rem+var(--under))] before:flex-1 after:flex-2", hasAbove ? "pt-14" : "pt-4", canSwipe && "[mask-image:linear-gradient(transparent,black_0.75rem)]")}>
                  {packWidth !== null && <SeriesDeck hasAbove={hasAbove} isPaused={isBusy} key={String(showEvents)} rows={rows} turn={canSwipe ? turn : 0} width={packWidth} onChange={handlePlace} onSelect={isWaiting ? ignore : handleInspect} onTurn={handleTurn} />}
                </div>
              </div>
            </>
          )
          : (
            <div className={"flex flex-col items-center py-20"}>
              <EventIcon size={56} />
              <p className={"mt-3 text-[0.9375rem]/5 text-stone-300"}>{showEvents ? "No event right now." : "No normal packs right now."}</p>
            </div>
          )}
      </section>

      {state.phase === "idle" && inspectPack && (
        <PackInspectOverlay
          isHeld={!!opening}
          nextCards={isRun && run.at > 0 ? run.packs[run.at] : undefined}
          pack={inspectPack}
          run={runBar}
          skipEntry={returningFromOpen}
          onClose={() => setInspectPack(null)}
          onEntryDone={handleEntryDone}
          onInfo={() => handleInfo(inspectPack)}
          onOpened={handleOpened}
          onPulled={handlePulled}
          onSkipPack={() => showCards(true)}
        />
      )}

      {opening && run && (
        <LazyPackOpening3D
          cards={run.packs[run.at]}
          key={run.at}
          nextCards={run.packs[run.at + 1]}
          pack={opening}
          run={runBar}
          startWidth={calcPackWidth()}
          onDone={() => showCards(true)}
          onFail={() => {
            // One bad moment is no reason to miss the next pack in 3D
            is3D.current = ++failures.current < MAX_FAILURES
            setOpening(null)
          }}
          onShown={() => setInspectPack(null)}
        />
      )}

      <PackOpeningOverlay
        allPacks={run?.isOver ? run.packs : undefined}
        run={runBar}
        state={state}
        onClose={handleContinue}
        onTapReveal={tapReveal}
      />

      {series && <SeriesPanel isDaily={!!pack?.isDaily} open={seriesOpen} openIds={packs.filter((item) => item.series === series).map((item) => item.id)} poolId={packs.find((item) => item.series === series)?.pool_id ?? null} series={series} onOpenChange={setSeriesOpen} />}
      <PackInfoPanel loading={infoLoading} open={infoOpen} pack={infoPack} onOpenChange={setInfoOpen} />
    </>
  )
}
