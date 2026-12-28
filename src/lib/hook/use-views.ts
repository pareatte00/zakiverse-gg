import { usePathname, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef } from "react"

/** The pages over a profile are kept in the address, so the back button and back swipe of a phone close them. */
export function useViews() {
  const params = useSearchParams()
  const pathname = usePathname()
  const view = params.get("view")
  /** How many were opened from here, and can be left by going back. */
  const depth = useRef(0)
  /** How far each one was scrolled, to come back to the same place. */
  const scrolled = useRef<Record<string, number>>({})

  useEffect(() => {
    const left = () => {
      depth.current = Math.max(0, depth.current - 1)
    }

    window.addEventListener("popstate", left)

    return () => window.removeEventListener("popstate", left)
  }, [])

  const open = useCallback((query: Record<string, string>) => {
    scrolled.current[view ?? ""] = scrollY
    depth.current++
    history.pushState(null, "", `${pathname}?${new URLSearchParams(query)}`)
  }, [ pathname, view ])
  const back = useCallback(() => {
    if (depth.current > 0) history.back()
    else history.replaceState(null, "", pathname)
  }, [ pathname ])

  useEffect(() => {
    // The challenge that was tapped scrolls itself into view.
    if (params.has("at")) return

    const top = scrolled.current[view ?? ""] ?? 0

    scrollTo(0, top)
    scrolled.current[view ?? ""] = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page changes
  }, [ view ])

  return { view, params, open, back }
}
