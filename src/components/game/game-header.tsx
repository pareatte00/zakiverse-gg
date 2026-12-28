"use client"

import { FriendsButton } from "@/components/game/friends-button"
import { InboxBell } from "@/components/game/inbox/inbox-bell"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useUser } from "@/components/provider/UserProvider"
import { Private } from "@/lib/const/const.url"
import { useCovered } from "@/lib/hook/use-covered"
import { shortNumber } from "@/lib/short-number"
import { cn } from "@/lib/utils"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"

const PAGE_TITLES: Record<string, string> = {
  [Private.Home]:       "Home",
  [Private.Collection]: "Collection",
  [Private.Profile]:    "Profile",
}

export function GameHeader() {
  const pathname = usePathname()
  const { coin } = useUser()
  const { countTo } = useChallenges()
  const isCovered = useCovered()
  const title = PAGE_TITLES[pathname] ?? (pathname.startsWith(Private.Profile) ? "Player" : "Zakiverse")

  return (
    <div className={"pointer-events-none fixed left-1/2 top-0 z-40 w-full max-w-[480px] -translate-x-1/2 px-4 pt-[calc(0.75rem+var(--safe-top))]"} hidden={isCovered}>
      <header className={cn("glass-island pointer-events-auto", "flex h-14 items-center justify-between pl-2 pr-1.5")}>
        {/* The bottom bar already shows which page this is, so the name is only for screen readers */}
        <h1 className={"sr-only"}>{title}</h1>

        <Link aria-label={"Zakiverse home"} className={"flex h-11 w-11 items-center justify-center rounded-full transition-[scale] duration-200 active:scale-95"} href={Private.Home} onClick={() => countTo("logo", 20)}>
          <Image priority alt={""} draggable={false} height={34} src={"/logo.svg"} width={34} />
        </Link>

        <div className={"flex items-center gap-1.5"}>
          {/* Currency */}
          <div className={"flex h-9 items-center gap-1.5 rounded-full bg-white/10 pl-2 pr-3.5"}>
            <Image priority alt={"Coins"} className={"h-5 w-5"} draggable={false} height={20} src={"/coin.svg"} width={20} />
            <span className={"min-w-4 text-[0.9375rem]/5 font-semibold tabular-nums text-stone-50"}>{coin === null ? "–" : shortNumber(coin)}</span>
          </div>

          <div className={"flex items-center"}>
            <FriendsButton />
            <InboxBell />
          </div>
        </div>
      </header>
    </div>
  )
}
