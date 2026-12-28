import { useEffect, useSyncExternalStore } from "react"

/** After something full screen closes, the next one may open right behind it. */
const REST_MS = 900

let holding = 0
let isQuiet = true
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function set(next: boolean) {
  isQuiet = next
  listeners.forEach((listener) => listener())
}

/** While on, no banner drops in: it would give away a card or cover it. */
export function useQuiet(on: boolean) {
  useEffect(() => {
    if (!on) return

    holding++
    clearTimeout(timer)
    set(false)

    return () => {
      holding--
      if (holding === 0) timer = setTimeout(() => set(true), REST_MS)
    }
  }, [ on ])
}

/** True while nothing full screen is open. */
export function useMayInterrupt() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)

    return () => listeners.delete(listener)
  }, () => isQuiet, () => true)
}
