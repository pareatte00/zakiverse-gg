"use client"

import { useMayInterrupt } from "@/lib/hook/use-quiet"
import { AnimatePresence } from "framer-motion"
import { createContext, Fragment, type ReactNode, useCallback, useContext, useState } from "react"

interface Banner {
  id:     string
  /** done puts it away and lets the next one come. */
  render: (done: () => void) => ReactNode
}

const BannerContext = createContext<(banner: Banner) => void>(() => {})

/** Banners drop in under the header one after the other, and wait while something full screen is open. */
export function BannerProvider({ children }: { children: ReactNode }) {
  const [ banners, setBanners ] = useState<Banner[]>([])
  const mayInterrupt = useMayInterrupt()
  const show = useCallback((banner: Banner) => setBanners((list) => [ ...list, banner ]), [])
  const done = useCallback(() => setBanners((list) => list.slice(1)), [])
  const banner = banners[0]

  return (
    <BannerContext value={show}>
      {children}

      <div className={"pointer-events-none fixed left-1/2 top-[calc(5.25rem+var(--safe-top))] z-60 w-full max-w-[480px] -translate-x-1/2 px-4"}>
        <AnimatePresence mode={"wait"}>
          {mayInterrupt && banner && <Fragment key={banner.id}>{banner.render(done)}</Fragment>}
        </AnimatePresence>
      </div>
    </BannerContext>
  )
}

export const useBanner = () => useContext(BannerContext)
