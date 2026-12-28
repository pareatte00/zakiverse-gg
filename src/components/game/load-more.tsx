"use client"

import { GameLoader } from "@/components/game/game-loader"
import { useEffect, useRef, useState } from "react"

/** Starts before the end is reached, so the next items are usually there in time. */
const AHEAD = "800px"

interface LoadMoreProps {
  /** The last page the list has. */
  page:   number
  /** Adds the next page and says whether that worked. */
  onLoad: () => Promise<boolean>
}

/** Put it after a list that has more pages: getting near it loads the next one. */
export function LoadMore({ page, onLoad }: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null)
  const onLoadRef = useRef(onLoad)
  const [ failed, setFailed ] = useState(false)

  useEffect(() => {
    onLoadRef.current = onLoad
  })

  // Asks once for each page. The page that arrives starts a new observer, which
  // reports right away when the end is still near.
  useEffect(() => {
    if (!ref.current || failed) return

    const observer = new IntersectionObserver(([ entry ]) => {
      if (!entry.isIntersecting) return

      observer.disconnect()
      void onLoadRef.current().catch(() => false).then((loaded) => {
        if (!loaded) setFailed(true)
      })
    }, { rootMargin: AHEAD })

    observer.observe(ref.current)

    return () => observer.disconnect()
  }, [ failed, page ])

  return (
    <div className={"flex h-12 items-center justify-center"} ref={ref}>
      {failed
        ? (
          <button className={"glass-island h-11 px-5 text-[0.8125rem]/4.5 font-semibold text-stone-200"} type={"button"} onClick={() => setFailed(false)}>
            Could not load more. Try again.
          </button>
        )
        : <GameLoader />}
    </div>
  )
}
