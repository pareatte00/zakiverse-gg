"use client"

import { AdminListBody, AdminSearch, AdminSelect, GridSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { PackCard } from "@/components/game/pack-card"
import { packAdminFindAll } from "@/lib/api/db/api.pack"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"
import Link from "next/link"

const FILTERS = [ "search", "unassigned" ]

export default function PacksPage() {
  const list = useAdminList(packAdminFindAll, { filters: FILTERS })

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"The card packs players open."} title={"Packs"} />

      <div className={"mt-6 flex flex-wrap gap-2"}>
        <AdminSearch list={list} placeholder={"Search packs"} />

        <AdminSelect
          label={"Pool"}
          options={[ { value: "", label: "All packs" }, { value: "true", label: "Not in a pool" } ]}
          value={list.filter("unassigned")}
          onChange={(unassigned) => list.setFilters({ unassigned })}
        />
      </div>

      <AdminListBody list={list} noun={"pack"} skeleton={<GridSkeleton />}>
        <div className={"grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]"}>
          {list.items.map((pack) => (
            <Link aria-label={pack.name} className={"block"} href={Admin.Packs.Detail(pack.id)} key={pack.id}>
              <PackCard pack={pack} tiltEnabled={false} />

              <p className={"mt-2 text-center text-xs text-muted-foreground"}>
                {pack.total_cards} {pack.total_cards === 1 ? "card" : "cards"}, {pack.pool_id ? "in a pool" : "not in a pool"}
              </p>
            </Link>
          ))}
        </div>
      </AdminListBody>
    </div>
  )
}
