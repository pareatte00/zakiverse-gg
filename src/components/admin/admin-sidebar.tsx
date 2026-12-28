"use client"

import { Badge } from "@/components/ui/badge"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { clearSession } from "@/lib/auth/session"
import { Admin, Private, Public } from "@/lib/const/const.url"
import { cn } from "@/lib/utils"
import { Bot, Boxes, CalendarCheck, Film, Gamepad2, Gift, History, Layers, LayoutDashboard, LogOut, type LucideIcon, Mail, Tag } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"

// Taller on a phone, where it is pressed with a thumb.
const BUTTON = "max-md:h-11 data-[active=true]:text-primary"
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
      { label: "Sent messages", href: Admin.Messages, icon: Mail },
    ],
  },
]

function Brand() {
  return (
    <div className={"flex items-center gap-2"}>
      <Image alt={""} className={"size-6"} height={24} src={"/logo.svg"} width={24} />
      <span className={"text-sm font-bold tracking-wider text-foreground"}>ZAKIVERSE</span>
      <Badge className={"text-primary"} variant={"secondary"}>ADMIN</Badge>
    </div>
  )
}

/** A column on wide screens, a menu behind the button of AdminTopBar on a phone. */
export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { setOpenMobile } = useSidebar()

  async function handleLogout() {
    await clearSession()
    toast.success("Logged out")
    router.push(Public.Login)
  }

  return (
    <Sidebar>
      <SidebarHeader className={"border-b border-sidebar-border p-4"}>
        <Brand />
      </SidebarHeader>

      <SidebarContent>
        {NAV.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.href || (item.href !== Admin.Dashboard && pathname.startsWith(`${item.href}/`))

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild className={BUTTON} isActive={active}>
                        <Link aria-current={active ? "page" : undefined} href={item.href} onClick={() => setOpenMobile(false)}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className={"border-t border-sidebar-border"}>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className={cn(BUTTON, "text-primary hover:text-primary")}>
              <Link href={Private.Home}>
                <Gamepad2 />
                <span>Back to Game</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton className={BUTTON} onClick={() => void handleLogout()}>
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export function AdminTopBar() {
  return (
    <header className={"sticky top-0 z-10 flex items-center justify-between border-b bg-sidebar px-4 py-2 md:hidden"}>
      <Brand />
      <SidebarTrigger className={"size-11"} />
    </header>
  )
}
