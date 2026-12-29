import { useEffect } from "react"

/** The page counts as still after this long without scrolling. */
const STILL_MS = 150

/** Marks the page while it scrolls, so that whatever has the class scroll-rest can wait. */
export function useScrollRest() {
  useEffect(() => {
    const page = document.documentElement
    let timer: ReturnType<typeof setTimeout>

    const handleScroll = () => {
      if (!("scrolling" in page.dataset)) page.dataset.scrolling = ""

      clearTimeout(timer)
      timer = setTimeout(() => delete page.dataset.scrolling, STILL_MS)
    }

    // Lists inside a sheet scroll by themselves, and only capture hears those.
    document.addEventListener("scroll", handleScroll, { capture: true, passive: true })

    return () => {
      document.removeEventListener("scroll", handleScroll, { capture: true })
      clearTimeout(timer)
      delete page.dataset.scrolling
    }
  }, [])
}
