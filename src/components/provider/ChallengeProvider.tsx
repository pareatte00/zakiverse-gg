"use client"

import { UnlockBanner } from "@/components/game/profile/unlock-banner"
import { useBanner } from "@/components/provider/BannerProvider"
import { useEchoes } from "@/components/provider/EchoProvider"
import { useUser } from "@/components/provider/UserProvider"
import { challengeCheck } from "@/lib/api/db/api.challenge"
import { useSilly } from "@/lib/hook/use-silly"
import { SEARCHES } from "@/lib/silly"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

/** Many things change together, and one check sees them all. */
const CHECK_MS = 1200
/** More than this at once become a single banner. */
const MAX_BANNERS = 3

interface ChallengeContextValue {
  /** Rewards that wait. */
  claimable:    number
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
const ChallengeContext = createContext<ChallengeContextValue>({ claimable: 0, setClaimable: nothing, revision: 0, check: nothing, unlock: nothing, countTo: nothing, seeOf: nothing, search: nothing })

/** Knows what the player has done, and says so with a banner when nothing else is going on. */
export function ChallengeProvider({ children }: { children: ReactNode }) {
  const { coin } = useUser()
  const { list: echoes } = useEchoes()
  const [ claimable, setClaimable ] = useState(0)
  const [ revision, setRevision ] = useState(0)
  const showBanner = useBanner()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const reported = useRef(new Set<string>())
  /** Reported by the page, not yet by the API. */
  const waiting = useRef(new Set<string>())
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
    if (payload.earned.length === 0) return

    setRevision((count) => count + 1)

    const news = payload.earned.length > MAX_BANNERS ? [ payload.earned ] : payload.earned.map((item) => [ item ])

    news.forEach((earned) => showBanner({ id: earned[0].code, render: (done) => <UnlockBanner earned={earned} onDone={done} /> }))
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

  const value = useMemo(() => ({ claimable, setClaimable, revision, check, unlock, countTo, seeOf, search }), [ claimable, revision, check, unlock, countTo, seeOf, search ])

  return <ChallengeContext value={value}>{children}</ChallengeContext>
}

export function useChallenges() {
  return useContext(ChallengeContext)
}
