"use client"

import { ActiveBadge } from "@/components/admin/admin-detail"
import { AdminListBody, AdminSearch, AdminSelect, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { packPoolFindAll } from "@/lib/api/db/api.pack-pool"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"

const FILTERS = [ "search", "banner_type", "is_active" ]

export default function PoolsPage() {
  const list = useAdminList(packPoolFindAll, { filters: FILTERS })

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"A pool is a banner in the game that shows its packs."} title={"Pools"} />

      <div className={"mt-6 flex flex-wrap gap-2"}>
        <AdminSearch list={list} placeholder={"Search pools"} />

        <AdminSelect
          label={"Type"}
          options={[ { value: "", label: "All types" }, { value: "standard", label: "Standard" }, { value: "featured", label: "Featured" } ]}
          value={list.filter("banner_type")}
          onChange={(banner_type) => list.setFilters({ banner_type })}
        />

        <AdminSelect
          label={"Status"}
          options={[ { value: "", label: "Active and off" }, { value: "true", label: "Active" }, { value: "false", label: "Off" } ]}
          value={list.filter("is_active")}
          onChange={(is_active) => list.setFilters({ is_active })}
        />
      </div>

      <AdminListBody list={list} noun={"pool"} skeleton={<RowsSkeleton />}>
        <AdminRows>
          {list.items.map((pool) => (
            <AdminRow
              badge={<ActiveBadge active={pool.is_active} />}
              href={Admin.Pools.Detail(pool.id)}
              image={pool.image}
              key={pool.id}
              note={`${pool.banner_type === "featured" ? "Featured" : "Standard"}${pool.rotation_type === "none" ? "" : `, changes ${pool.rotation_type}`}`}
              title={pool.name}
            />
          ))}
        </AdminRows>
      </AdminListBody>
    </div>
  )
}
