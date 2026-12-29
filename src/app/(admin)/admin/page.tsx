"use client"

import { AdminLink } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RecentChanges } from "@/components/admin/changes"
import { DashboardStatCard } from "@/components/admin/dashboard-stat-card"
import type { HttpResponse } from "@/lib/api/db/api"
import { animeAdminFindAll } from "@/lib/api/db/api.anime"
import { cardAdminFindAll } from "@/lib/api/db/api.card"
import { cardTagAdminFindAll } from "@/lib/api/db/api.card-tag"
import { checkInPlanFindAll } from "@/lib/api/db/api.check-in"
import { packAdminFindAll } from "@/lib/api/db/api.pack"
import { packPoolFindAll } from "@/lib/api/db/api.pack-pool"
import { Admin } from "@/lib/const/const.url"
import { Boxes, CalendarCheck, Film, Gift, Layers, type LucideIcon, Tag } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

interface Stat {
  label: string
  href:  string
  icon:  LucideIcon
  find:  (query: { page: number, page_size: number }) => Promise<{ response: HttpResponse<unknown[]> | null }>
}

const STATS: Stat[] = [
  { label: "Cards", href: Admin.Cards.List, icon: Layers, find: cardAdminFindAll },
  { label: "Tags", href: Admin.Tags.List, icon: Tag, find: cardTagAdminFindAll },
  { label: "Anime", href: Admin.Anime.List, icon: Film, find: animeAdminFindAll },
  { label: "Packs", href: Admin.Packs.List, icon: Gift, find: packAdminFindAll },
  { label: "Pools", href: Admin.Pools.List, icon: Boxes, find: packPoolFindAll },
  { label: "Check-ins", href: Admin.CheckIns.List, icon: CalendarCheck, find: checkInPlanFindAll },
]

export default function DashboardPage() {
  const [ totals, setTotals ] = useState<Record<string, number | undefined>>()

  useEffect(() => {
    void Promise.all(STATS.map(async ({ label, find }) => {
      const { response } = await find({ page: 1, page_size: 1 })

      return [ label, response?.meta?.total_items ] as const
    })).then((counts) => setTotals(Object.fromEntries(counts)))
  }, [])

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader
        description={(
          <>
            This site shows the game data. To add, change or delete something, ask in your
            {" "}
            <AdminLink href={Admin.ConnectMcp} label={"connected AI chat"} />
            .
          </>
        )}
        title={"Dashboard"}
      />

      <div className={"mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3"}>
        {STATS.map((stat) => (
          <Link className={"block"} href={stat.href} key={stat.label}>
            <DashboardStatCard icon={stat.icon} label={stat.label} loading={!totals} value={totals?.[stat.label] ?? "?"} />
          </Link>
        ))}
      </div>

      <RecentChanges title={"Latest changes"} />
    </div>
  )
}
