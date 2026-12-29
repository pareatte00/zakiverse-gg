"use client"

import { PopIcon, THUMB_SLIDE } from "@/components/game/pop-icon"
import { RedCount } from "@/components/game/red-count"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { Private } from "@/lib/const/const.url"
import { useCovered } from "@/lib/hook/use-covered"
import { useScrollRest } from "@/lib/hook/use-scroll-rest"
import { cn } from "@/lib/utils"
import { motion, MotionConfig } from "framer-motion"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { type MouseEvent, useEffect, useState } from "react"

const NAV_ITEMS = [
  { href: Private.Collection, icon: "/nav/cards.svg", label: "Cards" },
  // Home is where packs are opened, so it wears the pack icon.
  { href: Private.Home, icon: "/nav/packs.svg", label: "Home" },
  { href: Private.Profile, icon: "/nav/profile.svg", label: "Profile" },
]

export function GameNavbar() {
  const pathname = usePathname()
  const isCovered = useCovered()

  useScrollRest()

  const { claimable, cardPrizes, readySets } = useChallenges()
  // The tapped tab lights up at once instead of waiting for its page to load.
  const [ tapped, setTapped ] = useState<string | null>(null)
  const [ hops, setHops ] = useState(0)
  const activeIndex = NAV_ITEMS.findIndex((item) => item.href === (tapped ?? pathname))

  useEffect(() => setTapped(null), [ pathname ])

  function handleTap(event: MouseEvent, href: string) {
    // Opening in a new tab leaves this page where it is.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return

    setTapped(href)
    setHops((count) => count + 1)
  }

  return (
    <MotionConfig reducedMotion={"user"}>
      <div className={"pointer-events-none fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 px-3 pb-[max(0.75rem,var(--safe-bottom))]"} hidden={isCovered}>
        <nav aria-label={"Main"} className={"glass-island pointer-events-auto relative mx-auto flex h-16 w-64 max-w-full small:h-14 small:w-54 items-center p-1.25"}>
          {/* Moved by its own width, never measured on the page, so scrolling cannot throw it off */}
          {activeIndex >= 0 && (
            <motion.span
              aria-hidden
              animate={{ x: `${activeIndex * 100}%` }}
              className={"absolute inset-y-1.25 left-1.25"}
              initial={false}
              style={{ width: `calc((100% - 0.625rem) / ${NAV_ITEMS.length})` }}
              transition={THUMB_SLIDE}
            >
              <span
                className={cn(
                  "glass-island-thumb block h-full w-full rounded-full transition-colors duration-200",
                  // Opening packs is the heart of the game, so its thumb is gold like its icon.
                  NAV_ITEMS[activeIndex].href === Private.Home && "glass-island-thumb-gold",
                )}
              />
            </motion.span>
          )}

          {NAV_ITEMS.map((item, i) => {
            const isActive = i === activeIndex
            const waiting = item.href === Private.Profile ? claimable : item.href === Private.Collection ? cardPrizes + readySets : 0

            return (
              <Link
                aria-current={pathname === item.href ? "page" : undefined}
                aria-label={waiting > 0 ? `${item.label}, ${waiting} waiting` : item.label}
                className={cn(
                  "relative flex h-full flex-1 items-center justify-center rounded-full transition-opacity duration-200",
                  !isActive && item.href !== Private.Home && "opacity-80 hover:opacity-100",
                )}
                href={item.href}
                key={item.href}
                onClick={(event) => handleTap(event, item.href)}
              >
                <PopIcon className={"h-7.5 w-7.5"} play={isActive ? hops : 0} src={item.icon} />
                <RedCount className={"left-1/2 top-1 ml-1.5"} count={waiting} />
              </Link>
            )
          })}
        </nav>

      </div>
    </MotionConfig>
  )
}
