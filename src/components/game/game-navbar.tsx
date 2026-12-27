"use client"

import { Private } from "@/lib/const/const.url"
import { cn } from "@/lib/utils"
import { motion, MotionConfig } from "framer-motion"
import { BookOpen, Home, ShoppingCart, Sparkles, User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

const NAV_ITEMS = [
  { href: Private.Home, icon: Home, label: "Home" },
  { href: Private.Collection, icon: BookOpen, label: "Cards" },
  { href: Private.Packs, icon: Sparkles, label: "Packs" },
  { href: Private.Shop, icon: ShoppingCart, label: "Shop" },
  { href: Private.Profile, icon: User, label: "Profile" },
]

export function GameNavbar() {
  const pathname = usePathname()

  return (
    <MotionConfig reducedMotion={"user"}>
      <div className={"pointer-events-none fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 px-3 pb-3"}>
        <nav aria-label={"Main"} className={"glass-island pointer-events-auto flex h-16 items-center p-1.25"}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href
            // Opening packs is the heart of the game, so its tab stays gold.
            const isPacks = item.href === Private.Packs

            return (
              <Link
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                className={cn(
                  "relative flex h-full flex-1 items-center justify-center rounded-full",
                  "transition-[color,scale] duration-200 active:scale-95",
                  isPacks
                    ? isActive ? "text-amber-200" : "text-amber-400 hover:text-amber-300"
                    : isActive ? "text-stone-50" : "text-stone-100/85 hover:text-stone-50",
                )}
                href={item.href}
                key={item.href}
              >
                {isActive && (
                  <motion.span
                    className={cn("glass-island-thumb absolute inset-0 rounded-full", isPacks && "glass-island-thumb-gold")}
                    layoutId={"game-nav-thumb"}
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}

                <item.icon aria-hidden className={"relative h-6 w-6"} strokeWidth={1.75} />
              </Link>
            )
          })}
        </nav>
      </div>
    </MotionConfig>
  )
}
