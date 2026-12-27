"use client"

import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { clearSession } from "@/lib/auth/session"
import { Admin, Private, Public } from "@/lib/const/const.url"
import { cn } from "@/lib/utils"
import { Bot, Boxes, CalendarCheck, CreditCard, Film, Gamepad2, Gift, History, Layers, LayoutDashboard, LogOut, type LucideIcon, Menu, Tag } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

const NAV: Array<{ label: string, items: Array<{ label: string, href: string, icon: LucideIcon }> }> = [
  {
    label: "General",
    items: [
      { label: "Dashboard", href: Admin.Dashboard, icon: LayoutDashboard },
      { label: "Change history", href: Admin.Changes.List, icon: History },
      { label: "Connect AI", href: Admin.ConnectMcp, icon: Bot },
    ],
  },
  {
    label: "Collection",
    items: [
      { label: "Cards", href: Admin.Cards.List, icon: Layers },
      { label: "Tags", href: Admin.Tags.List, icon: Tag },
      { label: "Anime", href: Admin.Anime.List, icon: Film },
    ],
  },
  {
    label: "Game",
    items: [
      { label: "Packs", href: Admin.Packs.List, icon: Gift },
      { label: "Pools", href: Admin.Pools.List, icon: Boxes },
      { label: "Check-ins", href: Admin.CheckIns.List, icon: CalendarCheck },
    ],
  },
]

function Brand() {
  return (
    <div className={"flex items-center gap-2"}>
      <CreditCard className={"h-5 w-5 text-amber-500"} />
      <span className={"text-sm font-bold tracking-wider text-zinc-100"}>ZAKIVERSE</span>
      <Badge className={"bg-amber-500/15 text-amber-400 hover:bg-amber-500/20"} variant={"secondary"}>ADMIN</Badge>
    </div>
  )
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await clearSession()
    toast.success("Logged out")
    router.push(Public.Login)
  }

  return (
    <>
      <nav className={"flex-1 space-y-5 overflow-y-auto px-3 py-4"}>
        {NAV.map((group) => (
          <div key={group.label}>
            <p className={"mb-1.5 px-2.5 text-xs font-medium text-zinc-500"}>{group.label}</p>

            {group.items.map((item) => {
              const active = pathname === item.href || (item.href !== Admin.Dashboard && pathname.startsWith(`${item.href}/`))

              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors",
                    active ? "bg-amber-500/10 text-amber-400" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
                  )}
                  href={item.href}
                  key={item.href}
                  onClick={onNavigate}
                >
                  <item.icon className={"h-4 w-4 shrink-0"} />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className={"border-t border-zinc-800 px-3 py-3"}>
        <Link
          className={"flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-amber-400 transition-colors hover:bg-amber-500/10"}
          href={Private.Home}
        >
          <Gamepad2 className={"h-4 w-4 shrink-0"} />
          Back to Game
        </Link>

        <button
          className={"flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-zinc-400 transition-colors hover:bg-zinc-800/60 hover:text-red-400"}
          type={"button"}
          onClick={() => void handleLogout()}
        >
          <LogOut className={"h-4 w-4 shrink-0"} />
          Logout
        </button>
      </div>
    </>
  )
}

/** A column on wide screens, a menu behind a button on a phone. */
export function AdminSidebar() {
  const [ open, setOpen ] = useState(false)

  return (
    <>
      <aside className={"hidden w-60 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 md:flex"}>
        <div className={"border-b border-zinc-800 px-5 py-4"}>
          <Brand />
        </div>

        <NavLinks />
      </aside>

      <header className={"flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-2 md:hidden"}>
        <Brand />

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger aria-label={"Open menu"} className={"flex h-11 w-11 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800/60"}>
            <Menu className={"h-5 w-5"} />
          </SheetTrigger>

          <SheetContent aria-describedby={undefined} className={"flex w-64 flex-col gap-0 border-zinc-800 bg-zinc-950 p-0 pt-10"} side={"right"}>
            <SheetTitle className={"sr-only"}>Admin menu</SheetTitle>
            <NavLinks onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>
    </>
  )
}
