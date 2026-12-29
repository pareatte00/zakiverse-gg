"use client"

import type { Rarity } from "@/components/game/game-card"
import { GameLoader } from "@/components/game/game-loader"
import { PackCard } from "@/components/game/pack-card"
import { PackPrice } from "@/components/game/pack-price"
import { PackStatsPanel } from "@/components/game/pack-stats-panel"
import { enrichCard, type EnrichedPulledCard } from "@/components/game/pack-opening/use-pack-opening"
import { type PackRun, RunBar } from "@/components/game/pack-opening/run-bar"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useUser } from "@/components/provider/UserProvider"
import type { PackCount, PackPayload, PityInfoPayload, PullHistoryPayload } from "@/lib/api/db/api.pack"
import { packGetPityInfo, packGetPullHistory, packPull } from "@/lib/api/db/api.pack"
import { RARITIES } from "@/lib/const/const.rarity"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { cn } from "@/lib/utils"
import type { MotionValue } from "framer-motion"
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion"
import Image from "next/image"
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react"

/* ── Constants ── */

const KEYFRAMES = `
@keyframes pi-fade-in {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes pi-fade-out {
  0%   { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes sparkle-shimmer {
  0%   { background-position: 0% 50%; }
  100% { background-position: 200% 50%; }
}
`
const RARITY_CARD_BG: Record<string, string> = {
  common:    "linear-gradient(135deg, rgba(168,162,158,0.95) 0%, rgba(214,211,209,0.7) 50%, rgba(168,162,158,0.95) 100%)",
  rare:      "linear-gradient(135deg, rgba(59,130,246,0.95) 0%, rgba(96,165,250,0.7) 50%, rgba(59,130,246,0.95) 100%)",
  epic:      "linear-gradient(135deg, rgba(168,85,247,0.95) 0%, rgba(232,121,249,0.7) 50%, rgba(168,85,247,0.95) 100%)",
  legendary: "linear-gradient(135deg, rgba(245,158,11,0.95) 0%, rgba(251,191,36,0.7) 30%, rgba(239,68,68,0.5) 70%, rgba(245,158,11,0.95) 100%)",
  prismatic: "conic-gradient(from 0deg, rgba(196,181,253,0.95), rgba(249,168,212,0.95), rgba(165,243,252,0.95), rgba(221,214,254,0.95), rgba(251,207,232,0.95), rgba(153,246,228,0.95), rgba(196,181,253,0.95))",
}
const DISMISS_MS = 300
const PACK_MAX_WIDTH = 288
const PACK_WIDTH_VW = 72 // vw — responsive cap
const PACK_CQW_TOTAL = 192.1 // 18.5 + 169 + 4.6 (cqw units)
const SEAL_CQW = 18.5
const SEAL_CENTER_PCT = (SEAL_CQW / 2) / PACK_CQW_TOTAL // ~4.8%
const ZOOM_SCALE_MAX = 2.8
const LOCK_THRESHOLD_VH = 0.08
/** How long the pack stays where it was let go, so a fast slide shows what it chose too. */
const HOLD_MS = 330
/** From letting go until the pack opens. */
const CHOSEN_MS = 520
const DRAG_SPRING = { stiffness: 300, damping: 30, mass: 0.8 }
/** Goes a little too far and comes back, like something that clicks into place. */
const SNAP_SPRING = { stiffness: 900, damping: 26, mass: 0.8 }
const HISTORY_LIMIT = 20

export function calcPackWidth() {
  if (typeof window === "undefined") return PACK_MAX_WIDTH

  const fromWidth = window.innerWidth * PACK_WIDTH_VW / 100
  // Leave room for lock zones + padding — pack should fit in ~55% of viewport height
  const maxHeight = window.innerHeight * 0.55
  const fromHeight = maxHeight / (PACK_CQW_TOTAL / 100)

  return Math.min(PACK_MAX_WIDTH, fromWidth, fromHeight)
}

/* ── State Machine ── */

type InspectPhase = "inspect" | "selected" | "waiting" | "zooming" | "tearing" | "sliding" | "done" | "error"

interface InspectState {
  phase:         InspectPhase
  selectedPacks: PackCount | null
  cards:         EnrichedPulledCard[] | null
  highestRarity: Rarity | null
  error:         string | null
}

type InspectAction =
  | { type: "SELECT_PACKS", packs: PackCount }
  | { type: "SPRING_DONE" }
  | { type: "API_LOADED", cards: EnrichedPulledCard[], highestRarity: Rarity }
  | { type: "API_ERROR", error: string }
  | { type: "ZOOM_DONE" }
  | { type: "TEAR_COMPLETE" }
  | { type: "SLIDE_DONE" }
  | { type: "OPEN_NEXT", cards: EnrichedPulledCard[] }
  | { type: "RESET" }

const INITIAL_INSPECT: InspectState = {
  phase:         "inspect",
  selectedPacks: null,
  cards:         null,
  highestRarity: null,
  error:         null,
}
const bestOf = (cards: EnrichedPulledCard[]) => cards.reduce<Rarity>(
  (max, { rarity }) => RARITIES.indexOf(rarity) > RARITIES.indexOf(max) ? rarity : max,
  "common",
)

function inspectReducer(state: InspectState, action: InspectAction): InspectState {
  switch (action.type) {
    case "SELECT_PACKS":
      return { ...state, phase: "selected", selectedPacks: action.packs }

    case "SPRING_DONE":
      if (state.phase !== "selected") return state

      return { ...state, phase: state.cards ? "zooming" : "waiting" }

    case "API_LOADED":
      if (state.phase === "waiting") return { ...state, cards: action.cards, highestRarity: action.highestRarity, phase: "zooming" }

      return { ...state, cards: action.cards, highestRarity: action.highestRarity }

    case "API_ERROR":
      return { ...state, phase: "error", error: action.error }

    case "ZOOM_DONE":
      if (state.phase !== "zooming") return state

      return { ...state, phase: "tearing" }

    case "TEAR_COMPLETE":
      if (state.phase !== "tearing") return state

      return { ...state, phase: "sliding" }

    case "SLIDE_DONE":
      if (state.phase !== "sliding") return state

      return { ...state, phase: "done" }

    case "OPEN_NEXT":
      return { ...INITIAL_INSPECT, phase: "zooming", cards: action.cards, highestRarity: bestOf(action.cards) }

    case "RESET":
      return { ...INITIAL_INSPECT }

    default:
      return state
  }
}

/* ── API helper ── */

async function pullAndEnrich(packId: string, packs: PackCount) {
  const { response, status } = await packPull(packId, packs)

  if (response?.error?.code === "CON-001") throw new Error("Not enough coins.")

  if (status >= 400 || !response?.payload?.cards) {
    throw new Error(`Failed to open pack (${status})`)
  }

  const cards = response.payload.cards.map(enrichCard)

  if (cards.length === 0) throw new Error("No cards were pulled. The pack may be empty.")

  // They come in the order of the packs.
  const size = Math.ceil(cards.length / packs)
  const pulled = Array.from({ length: packs }, (_, i) => cards.slice(i * size, (i + 1) * size))

  return { pulled, coin: response.payload.balance.coin }
}

/* ── Main Component ── */

interface PackInspectOverlayProps {
  pack:         PackPayload | null
  skipEntry?:   boolean
  /** The cards of the next pack of a run, which opens without asking. */
  nextCards?:   EnrichedPulledCard[]
  /** Set while more than one pack is being opened. */
  run?:         PackRun
  /** The 3D opening is on its way, and goes over the pack as it is. */
  isHeld?:      boolean
  onPulled:     (packs: EnrichedPulledCard[][]) => void
  /** The pack is torn and gone. */
  onOpened:     () => void
  onSkipPack:   () => void
  onClose:      () => void
  onInfo:       () => void
  onEntryDone?: () => void
}

export function PackInspectOverlay({ pack, skipEntry, nextCards, run, isHeld, onPulled, onOpened, onSkipPack, onClose, onInfo, onEntryDone }: PackInspectOverlayProps) {
  const { play } = useGameSound()
  const { coin, setCoin } = useUser()
  const { countTo } = useChallenges()
  const [ state, dispatch ] = useReducer(inspectReducer, INITIAL_INSPECT)
  // ── Responsive pack width ──
  const [ packWidth, setPackWidth ] = useState(calcPackWidth)

  useEffect(() => {
    function handleResize() {
      setPackWidth(calcPackWidth())
    }

    window.addEventListener("resize", handleResize)

    return () => window.removeEventListener("resize", handleResize)
  }, [])
  // ── Swipe spring physics ──
  const rawY = useMotionValue(0)
  /** What the pack is held on now. */
  const [ caught, setCaught ] = useState<PackCount | null>(null)
  const springY = useSpring(rawY, caught ? SNAP_SPRING : DRAG_SPRING)
  const bump = useMotionValue(1)
  const isStill = useReducedMotion()
  const rawDelta = useMotionValue(0) // un-rubber-banded, used for lock zone + threshold
  const [ isDragging, setIsDragging ] = useState(false)
  const dragStartRef = useRef(0)
  // ── API tracking ──
  const apiCalledRef = useRef(false)
  // ── Frozen zoom target — prevents re-animation on phase change ──
  const zoomTargetRef = useRef({ scale: ZOOM_SCALE_MAX })
  const zoomFrozenRef = useRef(false)
  // ── Dismiss animation ──
  const [ isDismissing, setIsDismissing ] = useState(false)
  // ── Skip backdrop fade-in when returning from summary ──
  const skipFadeInRef = useRef(!!skipEntry || !!nextCards)
  // ── Stats panel ──
  const [ statsOpen, setStatsOpen ] = useState(false)
  const [ pityInfo, setPityInfo ] = useState<PityInfoPayload[]>([])
  const [ pullHistory, setPullHistory ] = useState<PullHistoryPayload[]>([])
  const [ statsLoading, setStatsLoading ] = useState(false)
  const [ historyPage, setHistoryPage ] = useState(1)
  const [ hasMoreHistory, setHasMoreHistory ] = useState(false)
  const loadStats = useCallback(async (packId: string) => {
    setStatsLoading(true)
    setPityInfo([])
    setPullHistory([])
    setHistoryPage(1)

    const [ pityRes, historyRes ] = await Promise.all([
      packGetPityInfo(packId),
      packGetPullHistory(packId, { page: 1, page_size: HISTORY_LIMIT }),
    ])

    setPityInfo(pityRes.response?.payload ?? [])
    setPullHistory(historyRes.response?.payload ?? [])
    setHasMoreHistory((historyRes.response?.meta?.page ?? 1) < (historyRes.response?.meta?.total_pages ?? 1))
    setStatsLoading(false)
  }, [])
  const loadMoreHistory = useCallback(async () => {
    if (!pack) return true

    const nextPage = historyPage + 1
    const { response } = await packGetPullHistory(pack.id, { page: nextPage, page_size: HISTORY_LIMIT })
    const pulls = response?.payload

    if (!pulls) return false

    setPullHistory((prev) => [ ...prev, ...pulls ])
    setHistoryPage(nextPage)
    setHasMoreHistory((response?.meta?.page ?? 1) < (response?.meta?.total_pages ?? 1))

    return true
  }, [ pack, historyPage ])
  const handleStatsOpen = useCallback(() => {
    if (!pack) return

    countTo("numbers", 10)
    setStatsOpen(true)
    void loadStats(pack.id)
  }, [ countTo, pack, loadStats ])

  // ── Reset on pack change (layout to position before paint) ──
  useLayoutEffect(() => {
    if (pack) {
      dispatch({ type: "RESET" })
      rawDelta.set(0)
      apiCalledRef.current = false
      setStatsOpen(false)
      zoomTargetRef.current = { scale: ZOOM_SCALE_MAX }
      zoomFrozenRef.current = false
      setIsDragging(false)
      setCaught(null)
      setIsDismissing(false)

      if (nextCards) {
        skipFadeInRef.current = true
        apiCalledRef.current = true
        rawY.set(0)
        springY.jump(0)
        dispatch({ type: "OPEN_NEXT", cards: nextCards })
      }
      else if (skipEntry) {
        // Returning from summary — just center it, no fade-in
        skipFadeInRef.current = true
        rawY.set(0)
        springY.jump(0)
        onEntryDone?.()
      }
      else {
        skipFadeInRef.current = false
        // Fresh open — animate from bottom
        const entryOffset = typeof window !== "undefined" ? window.innerHeight * 0.6 : 500

        rawY.set(entryOffset)
        springY.jump(entryOffset)

        // Next frame: change target so spring animates to center
        requestAnimationFrame(() => rawY.set(0))
      }
    }
  }, [ pack, nextCards, rawY, springY, rawDelta, skipEntry, onEntryDone ])

  const threshold = typeof window !== "undefined" ? window.innerHeight * LOCK_THRESHOLD_VH : 300
  // ── Rubber-band ──
  const rubberBand = useCallback((delta: number) => {
    const max = typeof window !== "undefined" ? window.innerHeight * 0.05 : 40
    const sign = Math.sign(delta)
    const abs = Math.min(Math.abs(delta), max)

    return sign * abs * (1 - abs / (2 * max))
  }, [])
  /** Tells hand, eye and ear that the pack clicked into place. Only Android can buzz. */
  const click = useCallback((strength: number) => {
    navigator.vibrate?.(strength * 100)
    if (!isStill) animate(bump, [ 1, 1 + strength, 1 ], { duration: 0.28, times: [ 0, 0.35, 1 ], ease: "easeOut" })
  }, [ bump, isStill ])
  // ── Pointer handlers (swipe) ──
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (state.phase !== "inspect") return

    setIsDragging(true)
    dragStartRef.current = e.clientY
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [ state.phase ])
  const snapDist = typeof window !== "undefined" ? window.innerHeight * 0.1 : 60
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging || state.phase !== "inspect") return

    const delta = e.clientY - dragStartRef.current

    rawDelta.set(delta)

    const zone = delta <= -threshold ? 1 : delta >= threshold ? 10 : null

    rawY.set(zone ? Math.sign(delta) * snapDist : rubberBand(delta))
    if (zone === caught) return

    setCaught(zone)

    if (zone) {
      play("pull-select")
      click(0.08)
    }
  }, [ isDragging, state.phase, caught, rawY, rawDelta, rubberBand, threshold, snapDist, play, click ])
  const handlePointerUp = useCallback(() => {
    if (!isDragging) return

    setIsDragging(false)

    if (caught) {
      play("pack-select")
      click(0.12)
      dispatch({ type: "SELECT_PACKS", packs: caught })

      return
    }

    rawDelta.set(0)
    rawY.set(0)
  }, [ isDragging, caught, rawDelta, rawY, play, click ])

  // ── Fire API on selection ──
  useEffect(() => {
    if (state.phase !== "selected" || !pack || apiCalledRef.current) return

    apiCalledRef.current = true

    void (async () => {
      try {
        const [ { pulled, coin } ] = await Promise.all([
          pullAndEnrich(pack.id, state.selectedPacks!),
          // The 3D opening goes over the pack, but not before the choice was seen.
          new Promise((resolve) => setTimeout(resolve, CHOSEN_MS)),
        ])

        setCoin(coin)

        onPulled(pulled)
        dispatch({ type: "API_LOADED", cards: pulled[0], highestRarity: bestOf(pulled[0]) })
      }
      catch (err) {
        console.error("[pack-inspect] API error:", err)
        dispatch({ type: "API_ERROR", error: err instanceof Error ? err.message : "Something went wrong." })
      }
    })()
  }, [ state.phase, state.selectedPacks, pack, setCoin, onPulled ])

  // ── Spring-back → zooming (or waiting for API) ──
  useEffect(() => {
    if (state.phase !== "selected") return

    const back = setTimeout(() => {
      setCaught(null)
      rawY.set(0)
    }, HOLD_MS)
    const timer = setTimeout(() => dispatch({ type: "SPRING_DONE" }), CHOSEN_MS)

    return () => {
      clearTimeout(back)
      clearTimeout(timer)
    }
  }, [ state.phase, rawY ])

  // ── Phase-based sound effects ──
  useEffect(() => {
    if (state.phase === "sliding") play("pack-slide")
  }, [ state.phase, play ])

  // ── Dismiss animation ──
  const handleDismiss = useCallback(() => {
    if (isDismissing) return

    countTo("cold_feet", 10)
    setStatsOpen(false)
    setIsDismissing(true)

    // Slide pack down
    const exitOffset = typeof window !== "undefined" ? window.innerHeight * 0.8 : 600

    rawY.set(exitOffset)

    // Fire onClose after animation
    setTimeout(() => {
      setIsDismissing(false)
      onClose()
    }, DISMISS_MS)
  }, [ countTo, isDismissing, rawY, onClose ])

  // ── Done → hand off ──
  useEffect(() => {
    if (state.phase === "done") onOpened()
  }, [ state.phase, onOpened ])

  if (!pack) return null

  const showControls = state.phase === "inspect"
  const isWaiting = !!isHeld && state.phase === "zooming"
  const isZoomed = (state.phase === "zooming" && !isHeld) || state.phase === "tearing" || state.phase === "sliding"
  const useSpringDrag = state.phase === "inspect" || state.phase === "selected" || state.phase === "waiting" || isWaiting
  // Dynamic zoom: fit zoomed pack within viewport (leave 8% padding each side)
  const vw = typeof window !== "undefined" ? window.innerWidth : 400
  const vh = typeof window !== "undefined" ? window.innerHeight : 800
  const maxZoomByWidth = (vw * 0.84) / packWidth
  const maxZoomByHeight = (vh * 0.84) / (packWidth * (PACK_CQW_TOTAL / 100))
  const zoomScale = Math.min(ZOOM_SCALE_MAX, maxZoomByWidth, maxZoomByHeight)
  const packHeightPx = packWidth * (PACK_CQW_TOTAL / 100)

  // Freeze zoom target on first entry — same ref across zooming → tearing
  if (state.phase === "zooming" && !isHeld && !zoomFrozenRef.current) {
    zoomTargetRef.current = { scale: zoomScale }
    zoomFrozenRef.current = true
  }

  return (
    <>
      <style>{KEYFRAMES}</style>

      {/* Dark backdrop */}
      <div
        className={"fixed inset-0 z-[70]"}
        style={{
          backgroundColor: isZoomed ? "rgba(0,0,0,0.95)" : "rgba(0,0,0,0.8)",
          transition:      "background-color 0.3s ease",
          animation:       isDismissing
            ? `pi-fade-out ${DISMISS_MS}ms ease forwards`
            : skipFadeInRef.current
              ? "none"
              : "pi-fade-in 0.2s ease",
        }}
        onClick={showControls && !isDismissing ? handleDismiss : undefined}
      />

      {/* Lock zones */}
      {([ 1, 10 ] as const).map((packs) => (state.phase === "inspect" || isDismissing || (state.phase === "selected" && state.selectedPacks === packs)) && (
        <LockZone coin={coin} cost={pack.cost * packs} dismissing={isDismissing} dragY={rawDelta} isChosen={state.phase === "selected"} key={packs} packs={packs} position={packs === 1 ? "top" : "bottom"} skipFadeIn={skipFadeInRef.current} threshold={threshold} />
      ))}

      {/* Main content */}
      <div className={"pointer-events-none fixed inset-0 z-[80] overflow-hidden"}>

        {/* Card preview behind pack — revealed as pack slides away */}
        {(state.phase === "tearing" || state.phase === "sliding") && state.cards?.[0] && (() => {
          const [ firstCard ] = state.cards
          const previewW = Math.min(260, vw * 0.62)
          const previewH = previewW * 1.5
          const previewR = Math.round(previewW * 0.08)
          const bg = RARITY_CARD_BG[firstCard.rarity] ?? RARITY_CARD_BG.common

          return (
            <div className={"absolute inset-0 z-0 flex items-center justify-center"}>
              <div
                className={"corner-round"}
                style={{
                  width:          previewW,
                  height:         previewH,
                  borderRadius:   previewR,
                  background:     bg,
                  backgroundSize: "200% 200%",
                  animation:      "sparkle-shimmer 2s linear infinite",
                }}
              />
            </div>
          )
        })()}

        {/* Pack wrapper — absolutely centered, spring drag + zoom */}
        <motion.div
          animate={
            state.phase === "sliding"
              ? { ...zoomTargetRef.current, y: vh }
              : isZoomed
                ? zoomTargetRef.current
                : { scale: 1, ...(useSpringDrag ? {} : { y: 0 }) }
          }
          className={"pointer-events-auto absolute left-1/2 top-1/2 z-10 touch-none select-none"}
          style={{
            width:           packWidth,
            x:               "-50%",
            y:               useSpringDrag ? springY : undefined,
            marginTop:       -packHeightPx / 2,
            transformOrigin: `50% ${SEAL_CENTER_PCT * 100}%`,
          }}
          transition={
            state.phase === "sliding"
              ? { type: "tween", duration: 0.25, ease: [ 0.4, 0, 1, 1 ] }
              : state.phase === "tearing"
                ? { duration: 0 }
                : isZoomed
                  ? { type: "spring", stiffness: 200, damping: 25 }
                  : { type: "spring", stiffness: 300, damping: 30 }
          }
          onAnimationComplete={() => {
            if (state.phase === "zooming" && !isHeld) dispatch({ type: "ZOOM_DONE" })
            if (state.phase === "sliding") setTimeout(() => dispatch({ type: "SLIDE_DONE" }), 200)
          }}
          onPointerCancel={state.phase === "inspect" ? handlePointerUp : undefined}
          onPointerDown={state.phase === "inspect" ? handlePointerDown : undefined}
          onPointerMove={state.phase === "inspect" ? handlePointerMove : undefined}
          onPointerUp={state.phase === "inspect" ? handlePointerUp : undefined}
        >
          <motion.div style={{ scale: bump }}>
            <PackCard
              highestRarity={state.highestRarity}
              isTearing={state.phase === "tearing"}
              pack={pack}
              tiltEnabled={!isDragging && state.phase === "inspect"}
              onTearComplete={() => dispatch({ type: "TEAR_COMPLETE" })}
            />
          </motion.div>
        </motion.div>

        {(state.phase === "waiting" || isWaiting) && (
          <motion.div animate={{ opacity: 1 }} className={"absolute inset-x-0 top-1/2 flex justify-center"} initial={{ opacity: 0 }} style={{ marginTop: packHeightPx / 2 + 28 }} transition={{ delay: 0.8 }}>
            <GameLoader />
          </motion.div>
        )}

        {/* Error state */}
        {state.phase === "error" && (
          <div
            className={"pointer-events-auto absolute left-1/2 top-1/2 flex -translate-x-1/2 flex-col items-center gap-3"}
            style={{ marginTop: packHeightPx / 2 + 16 }}
          >
            <p className={"text-[0.9375rem]/5 text-red-400"}>{state.error}</p>

            <button
              className={"rounded-full bg-stone-800 h-11 px-5 text-[0.9375rem]/5 text-stone-300 transition-colors hover:bg-stone-700"}
              type={"button"}
              onClick={onClose}
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* Pack info on the left edge, pull stats on the right */}
      {showControls && !statsOpen && !isDismissing && (
        <>
          <EdgeButton label={"Pack info"} side={"left"} skipFadeIn={skipFadeInRef.current} onClick={onInfo}>
            <Image alt={""} className={"h-8 w-8"} draggable={false} height={32} src={"/nav/info.svg"} width={32} />
          </EdgeButton>

          <EdgeButton label={"Pull stats"} side={"right"} skipFadeIn={skipFadeInRef.current} onClick={handleStatsOpen}>
            <Image alt={""} className={"h-8 w-8"} draggable={false} height={32} src={"/nav/stats.svg"} width={32} />
          </EdgeButton>
        </>
      )}

      {run && (isZoomed || isWaiting) && <RunBar run={run} onSkipPack={onSkipPack} />}

      <PackStatsPanel
        hasMore={hasMoreHistory}
        history={pullHistory}
        loading={statsLoading}
        open={statsOpen}
        page={historyPage}
        pity={pityInfo}
        onLoadMore={loadMoreHistory}
        onOpenChange={setStatsOpen}
      />
    </>
  )
}

/* ── Edge Button ── */

interface EdgeButtonProps {
  label:      string
  side:       "left" | "right"
  skipFadeIn: boolean
  onClick:    () => void
  children:   ReactNode
}

function EdgeButton({ label, side, skipFadeIn, onClick, children }: EdgeButtonProps) {
  return (
    <button
      aria-label={label}
      className={cn(
        "fixed top-1/2 z-[92] flex h-14 w-14 -translate-y-1/2 items-center justify-center bg-stone-800/80 text-stone-300 backdrop-blur-sm transition-colors hover:bg-stone-700/80 hover:text-stone-100",
        side === "left" ? "left-0 rounded-r-full" : "right-0 rounded-l-full",
      )}
      style={{
        animation: skipFadeIn ? "none" : "pi-fade-in 0.3s ease 0.4s forwards",
        opacity:   skipFadeIn ? 1 : 0,
      }}
      type={"button"}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/* ── Lock Zone ── */

interface LockZoneProps {
  position:    "top" | "bottom"
  dragY:       MotionValue<number>
  threshold:   number
  packs:       PackCount
  /** Coins for all of them. */
  cost:        number
  /** What the player has, null until it is loaded. */
  coin:        number | null
  /** The player let go on it. */
  isChosen:    boolean
  dismissing?: boolean
  skipFadeIn?: boolean
}

function LockZone({ position, dragY, threshold, packs, cost, coin, isChosen, dismissing, skipFadeIn }: LockZoneProps) {
  const isTop = position === "top"
  const opacity = useTransform(
    dragY,
    isTop ? [ -threshold, -threshold * 0.3, 0 ] : [ 0, threshold * 0.3, threshold ],
    isTop ? [ 1, 0.3, 0.15 ] : [ 0.15, 0.3, 1 ],
  )
  const isActive = useTransform(dragY, (v: number) =>
    isTop ? v <= -threshold : v >= threshold)
  const [ active, setActive ] = useState(false)

  useEffect(() => {
    const unsub = isActive.on("change", (v) => setActive(v as boolean))

    return unsub
  }, [ isActive ])

  const baseColor = active ? "245,158,11" : "255,255,255"
  const strongA = isChosen ? 0.65 : active ? 0.4 : 0.12
  const chosenFade = `pi-fade-out ${CHOSEN_MS - HOLD_MS}ms ease ${HOLD_MS}ms forwards`
  // Always on the side of the pack, so the top and the bottom mirror each other.
  const price = <PackPrice className={"my-1"} coins={cost} short={coin !== null && coin < cost} />

  return (
    <>
      {/* Background gradient — fades with drag */}
      <motion.div
        className={cn(
          "pointer-events-none fixed z-[90]",
          isTop ? "inset-x-0 top-0" : "inset-x-0 bottom-0",
        )}
        style={{
          height:     "22vh",
          opacity,
          background: isTop
            ? `linear-gradient(to bottom, rgba(${baseColor},${strongA}) 0%, rgba(${baseColor},${strongA}) 30%, transparent 100%)`
            : `linear-gradient(to top, rgba(${baseColor},${strongA}) 0%, rgba(${baseColor},${strongA}) 30%, transparent 100%)`,
          ...(dismissing ? { animation: `pi-fade-out ${DISMISS_MS}ms ease forwards` } : isChosen ? { animation: chosenFade } : {}),
        }}
      />

      {/* Label — fades in after pack entry */}
      <div
        className={cn(
          "pointer-events-none fixed z-[91] flex flex-col items-center",
          isTop ? "inset-x-0 top-0 justify-start pt-[max(1.5rem,calc(var(--safe-top)+0.5rem))]" : "inset-x-0 bottom-0 justify-end pb-[max(1.5rem,calc(var(--safe-bottom)+0.5rem))]",
        )}
        style={{
          height:    "16vh",
          opacity:   skipFadeIn || isChosen ? 1 : 0,
          animation: dismissing
            ? `pi-fade-out ${DISMISS_MS}ms ease forwards`
            : isChosen
              ? chosenFade
              : skipFadeIn
                ? "none"
                : "pi-fade-in 0.3s ease 0.25s forwards",
        }}
      >
        {isTop && (
          <span className={cn("text-[0.8125rem]/4.5 font-semibold uppercase tracking-widest text-white/75", active && "text-amber-200")}>
            Open
          </span>
        )}

        {!isTop && price}

        <motion.span
          animate={{ scale: isChosen ? 1.35 : active ? 1.2 : 1 }}
          className={cn(
            "relative text-4xl font-black tabular-nums text-white",
            active && "text-amber-200",
          )}
          transition={{ type: "spring", stiffness: 700, damping: 14, mass: 0.6 }}
        >
          {packs}

          {isChosen && (
            <motion.span
              animate={{ scale: 2.4, opacity: 0 }}
              className={"absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full border-3 border-amber-200"}
              initial={{ scale: 0.6, opacity: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          )}
        </motion.span>

        {isTop && price}

        {!isTop && (
          <span className={cn("text-[0.8125rem]/4.5 font-semibold uppercase tracking-widest text-white/75", active && "text-amber-200")}>
            Open
          </span>
        )}
      </div>
    </>
  )
}
