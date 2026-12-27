"use client"

import { Private } from "@/lib/const/const.url"
import { cn } from "@/lib/utils"
import { Bell } from "lucide-react"
import { usePathname } from "next/navigation"

const PAGE_TITLES: Record<string, string> = {
  [Private.Home]:       "Home",
  [Private.Packs]:      "Packs",
  [Private.Collection]: "Collection",
  [Private.Shop]:       "Shop",
  [Private.Profile]:    "Profile",
}

export function GameHeader() {
  const pathname = usePathname()
  const title = PAGE_TITLES[pathname] ?? "Zakiverse"

  return (
    <div className={"pointer-events-none fixed left-1/2 top-0 z-40 w-full max-w-[480px] -translate-x-1/2 px-3 pt-3"}>
      <header className={cn("glass-island pointer-events-auto", "flex h-14 items-center justify-between pl-5 pr-2")}>
        <h1 className={"text-base font-bold tracking-wide text-stone-50"}>
          {title}
        </h1>

        <div className={"flex items-center gap-1.5"}>
          {/* Currency */}
          <div className={"flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5"}>
            <span className={"text-xs text-amber-300"}>◆</span>
            <span className={"text-xs font-semibold text-stone-50"}>1,250</span>
          </div>

          {/* Notifications */}
          <button
            aria-label={"Notifications"}
            className={"relative flex h-10 w-10 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-white/10 hover:text-stone-50"}
            type={"button"}
          >
            <Bell className={"h-4.5 w-4.5"} />
            {/* Unread dot */}
            <span className={"absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-red-500"} />
          </button>
        </div>
      </header>
    </div>
  )
}
