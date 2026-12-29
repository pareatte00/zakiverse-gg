"use client"

import { useMayInterrupt } from "@/lib/hook/use-quiet"
import { AnimatePresence, motion } from "framer-motion"
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from "react"

interface Banner {
  id:     string
  /** done puts it away and lets the next one come. */
  render: (done: () => void) => ReactNode
}

const BannerContext = createContext<(banner: Banner) => void>(() => {})
/** Swiped up this far, or this fast, a banner goes away. */
const AWAY_PX = 28
const AWAY_SPEED = 300

/** Lets a banner be swiped up to put it away. */
function SwipeAway({ children, onAway }: { children: ReactNode, onAway: () => void }) {
  const [ isAway, setIsAway ] = useState(false)
  const isDragged = useRef(false)

  return (
    <motion.div
      animate={isAway ? { y: -180, opacity: 0 } : undefined}
      drag={isAway ? false : "y"}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 1, bottom: 0.1 }}
      dragMomentum={false}
      transition={{ duration: 0.2, ease: "easeOut" }}
      onAnimationComplete={() => isAway && onAway()}
      onClickCapture={(e) => {
        // Letting go of a button after a swipe is not a tap on it.
        if (isDragged.current) e.stopPropagation()
      }}
      onDragEnd={(_, { offset, velocity }) => {
        if (offset.y < -AWAY_PX || velocity.y < -AWAY_SPEED) setIsAway(true)
      }}
      onDragStart={() => {
        isDragged.current = true
      }}
      onPointerDownCapture={() => {
        isDragged.current = false
      }}
    >
      {children}
    </motion.div>
  )
}

/** Banners drop in under the header one after the other, and wait while something full screen is open. */
export function BannerProvider({ children }: { children: ReactNode }) {
  const [ banners, setBanners ] = useState<Banner[]>([])
  const mayInterrupt = useMayInterrupt()
  const show = useCallback((banner: Banner) => setBanners((list) => [ ...list, banner ]), [])
  const banner = banners[0]
  const done = useCallback(() => setBanners((list) => list.filter((item) => item !== banner)), [ banner ])

  return (
    <BannerContext value={show}>
      {children}

      <div className={"pointer-events-none fixed left-1/2 top-[calc(5.25rem+var(--safe-top))] z-60 w-full max-w-[480px] -translate-x-1/2 px-4"}>
        <AnimatePresence mode={"wait"}>
          {mayInterrupt && banner && <SwipeAway key={banner.id} onAway={done}>{banner.render(done)}</SwipeAway>}
        </AnimatePresence>
      </div>
    </BannerContext>
  )
}

export const useBanner = () => useContext(BannerContext)
