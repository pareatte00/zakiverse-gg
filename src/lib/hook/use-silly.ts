import { timesOf } from "@/lib/silly"
import { useEffect } from "react"

const TAPS = 30
const TAP_MS = 5000
const SCREENS = 100
const GLANCES = 10
const AWAY_MS = 3_600_000
const STAY_MS = 600_000
const RELOADS = 5
const RELOAD_KEY = "reloads"

/** Watches the whole site for the silly things that belong to no page. */
export function useSilly(unlock: (code: string) => void) {
  useEffect(() => {
    let taps: number[] = []
    let scrolled = 0
    let last = scrollY
    let glances = 0
    let leftAt = 0
    let before = new Date()
    const stop = new AbortController()
    const { signal } = stop

    window.addEventListener("pointerdown", () => {
      taps = [ ...taps.filter((at) => at > Date.now() - TAP_MS), Date.now() ]
      if (taps.length >= TAPS) unlock("masher")
    }, { signal })
    window.addEventListener("scroll", () => {
      const step = Math.abs(scrollY - last)

      last = scrollY
      // A bigger jump is a page that opened, not a thumb.
      if (step < innerHeight) scrolled += step
      if (scrolled > SCREENS * innerHeight) unlock("marathon")
    }, { signal, passive: true })
    window.addEventListener("offline", () => unlock("offline"), { signal })
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        leftAt = Date.now()

        return
      }

      glances++
      if (glances >= GLANCES) unlock("glance")
      if (leftAt && Date.now() - leftAt > AWAY_MS) unlock("away")
    }, { signal })

    if (matchMedia("(pointer: coarse)").matches) {
      matchMedia("(orientation: landscape)").addEventListener("change", (e) => {
        if (e.matches) unlock("sideways")
      }, { signal })
    }

    // timeOrigin is the moment this page was loaded, so one load is never counted twice.
    const loads = [ ...new Set([ ...JSON.parse(sessionStorage.getItem(RELOAD_KEY) ?? "[]") as number[], performance.timeOrigin ]) ].filter((at) => at > Date.now() - 60_000)

    sessionStorage.setItem(RELOAD_KEY, JSON.stringify(loads))
    // One more than the reloads, for the first visit.
    if (loads.length > RELOADS) unlock("refresh")

    const look = () => {
      const now = new Date()

      timesOf(now, before).forEach(unlock)
      before = now
    }
    const clock = setInterval(look, 5000)
    const stay = setTimeout(() => unlock("furniture"), STAY_MS)

    look()

    return () => {
      stop.abort()
      clearInterval(clock)
      clearTimeout(stay)
    }
  }, [ unlock ])
}
