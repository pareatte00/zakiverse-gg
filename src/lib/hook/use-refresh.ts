import { useEffect } from "react"

const REFRESH_MS = 60_000
const IDLE_MS = 5 * 60_000

/**
 * Runs refresh every minute and when the player comes back. A page nobody touches
 * stops asking, so a game left open does not keep the database awake.
 */
export function useRefresh(refresh: () => Promise<unknown>) {
  useEffect(() => {
    let usedAt = Date.now()
    const stop = new AbortController()
    const { signal } = stop
    const isIdle = () => Date.now() - usedAt > IDLE_MS
    const run = () => {
      if (document.visibilityState === "visible") void refresh()
    }
    const use = () => {
      const wasIdle = isIdle()

      usedAt = Date.now()
      if (wasIdle) run()
    }

    for (const event of [ "pointerdown", "pointermove", "keydown", "wheel" ]) window.addEventListener(event, use, { signal, passive: true })

    document.addEventListener("visibilitychange", () => {
      usedAt = Date.now()
      run()
    }, { signal })

    const id = setInterval(() => {
      if (!isIdle()) run()
    }, REFRESH_MS)

    return () => {
      clearInterval(id)
      stop.abort()
    }
  }, [ refresh ])
}
