"use client"

import { UnlockBanner } from "@/components/game/profile/unlock-banner"
import { useBanner } from "@/components/provider/BannerProvider"
import { useEchoes } from "@/components/provider/EchoProvider"
import { useUser } from "@/components/provider/UserProvider"
import { challengeCheck, type ChallengePayload } from "@/lib/api/db/api.challenge"
import { useSilly } from "@/lib/hook/use-silly"
import { SEARCHES } from "@/lib/silly"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

/** Many things change together, and one check sees them all. */
const CHECK_MS = 1200
/** A new player does something for the first time all the time. What comes sooner waits for the next banner, and the number on Profile counts it. */
const BANNER_EVERY_MS = 10 * 60_000
const BANNER_KEY = "challenge-banner-at"
/** These answer something odd the player just did, so they are only funny right away. */
const AT_ONCE = [ "Secrets", "Search bar" ]

interface ChallengeContextValue {
  /** Rewards that wait. */
  claimable:    number
  /** Prizes of cards at the top level that wait. */
  cardPrizes:   number
  /** Sets that can be solved with the cards the player has. */
  readySets:    number
  setClaimable: (count: number) => void
  /** Goes up whenever a challenge was done, for lists that show them. */
  revision:     number
  /** Looks for challenges that are done now. */
  check:        () => void
  /** Reports a challenge that only the website can see. */
  unlock:       (code: string) => void
  /** Unlocks after this many times in one visit. of counts each thing by itself. */
  countTo:      (code: string, goal: number, of?: string) => void
  /** Unlocks after this many different things in one visit. */
  seeOf:        (code: string, goal: number, what: string) => void
  /** Some searches are a challenge. */
  search:       (text: string) => void
}

const nothing = () => {}
const ChallengeContext = createContext<ChallengeContextValue>({ claimable: 0, cardPrizes: 0, readySets: 0, setClaimable: nothing, revision: 0, check: nothing, unlock: nothing, countTo: nothing, seeOf: nothing, search: nothing })

/** Knows what the player has done, and says so with a banner when nothing else is going on. */
export function ChallengeProvider({ children }: { children: ReactNode }) {
  const { coin } = useUser()
  const { list: echoes } = useEchoes()
  const [ claimable, setClaimable ] = useState(0)
  const [ cardPrizes, setCardPrizes ] = useState(0)
  const [ readySets, setReadySets ] = useState(0)
  const [ revision, setRevision ] = useState(0)
  const showBanner = useBanner()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const reported = useRef(new Set<string>())
  /** Reported by the page, not yet by the API. */
  const waiting = useRef(new Set<string>())
  /** Done, but not told yet. */
  const untold = useRef<ChallengePayload[]>([])
  const counts = useRef<Record<string, number>>({})
  const seen = useRef<Record<string, Set<string>>>({})
  const tickets = echoes?.tickets
  const send = useCallback(async () => {
    const codes = [ ...waiting.current ]
    const answer = await challengeCheck(codes).catch(() => null)
    const payload = answer?.response?.payload

    // Without a connection they stay, and go with the next check.
    if (!payload) return

    codes.forEach((code) => waiting.current.delete(code))
    setClaimable(payload.claimable)
    setCardPrizes(payload.card_prizes)
    setReadySets(payload.ready_sets)
    if (payload.earned.length === 0) return

    setRevision((count) => count + 1)

    const tell = (earned: ChallengePayload[]) => earned.length > 0 && showBanner({ id: earned[0].code, render: (done) => <UnlockBanner earned={earned} onDone={done} /> })
    const isAtOnce = (item: ChallengePayload) => AT_ONCE.includes(item.group)

    tell(payload.earned.filter(isAtOnce))
    untold.current.push(...payload.earned.filter((item) => !isAtOnce(item)))
    if (untold.current.length === 0 || Date.now() - Number(localStorage.getItem(BANNER_KEY)) < BANNER_EVERY_MS) return

    localStorage.setItem(BANNER_KEY, String(Date.now()))
    tell(untold.current)
    untold.current = []
  }, [ showBanner ])
  const check = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void send(), CHECK_MS)
  }, [ send ])
  const unlock = useCallback((code: string) => {
    if (reported.current.has(code)) return

    reported.current.add(code)
    waiting.current.add(code)
    check()
  }, [ check ])
  const countTo = useCallback((code: string, goal: number, of = "") => {
    const key = `${code} ${of}`

    counts.current[key] = (counts.current[key] ?? 0) + 1
    if (counts.current[key] >= goal) unlock(code)
  }, [ unlock ])
  const seeOf = useCallback((code: string, goal: number, what: string) => {
    const all = seen.current[code] ??= new Set()

    all.add(what)
    if (all.size >= goal) unlock(code)
  }, [ unlock ])
  const search = useCallback((text: string) => {
    const code = SEARCHES[text.trim().toLowerCase()]

    if (code) unlock(code)
  }, [ unlock ])

  useSilly(unlock)

  // Packs, claims and picks all change the coins or the tickets.
  useEffect(() => {
    if (coin !== null && tickets !== undefined) check()
  }, [ check, coin, tickets ])

  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible") check()
    }

    window.addEventListener("online", look)
    document.addEventListener("visibilitychange", look)

    return () => {
      clearTimeout(timer.current)
      window.removeEventListener("online", look)
      document.removeEventListener("visibilitychange", look)
    }
  }, [ check ])

  const value = useMemo(() => ({ claimable, cardPrizes, readySets, setClaimable, revision, check, unlock, countTo, seeOf, search }), [ claimable, cardPrizes, readySets, revision, check, unlock, countTo, seeOf, search ])

  return <ChallengeContext value={value}>{children}</ChallengeContext>
}

export function useChallenges() {
  return useContext(ChallengeContext)
}
