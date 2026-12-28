import { useEffect, useRef } from "react"

const CODE = "UUDDLRLR"
const MIN_SWIPE = 30
const KEYS: Record<string, string> = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }

/** Runs after up, up, down, down, left, right, left, right, swiped or on the arrow keys. */
export function useSwipeCode(onDone: () => void) {
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    let last = ""
    let from: Touch | null = null
    const stop = new AbortController()
    const { signal } = stop
    const add = (way: string) => {
      last = (last + way).slice(-CODE.length)
      if (last === CODE) doneRef.current()
    }

    window.addEventListener("keydown", (e) => {
      if (KEYS[e.key]) add(KEYS[e.key])
    }, { signal })
    window.addEventListener("touchstart", (e) => {
      from = e.touches[0]
    }, { signal, passive: true })
    window.addEventListener("touchend", (e) => {
      const to = e.changedTouches[0]

      if (!from) return

      const x = to.clientX - from.clientX
      const y = to.clientY - from.clientY

      if (Math.max(Math.abs(x), Math.abs(y)) >= MIN_SWIPE) add(Math.abs(x) > Math.abs(y) ? x > 0 ? "R" : "L" : y > 0 ? "D" : "U")

      from = null
    }, { signal, passive: true })

    return () => stop.abort()
  }, [])
}
