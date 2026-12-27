"use client"

import { ActiveBadge, AdminFields, AdminLink, AdminPlaceholder, AdminSection, formatDateTime } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { RecentChanges } from "@/components/admin/changes"
import { packPoolAdminFindOneById, type PackPoolPayload } from "@/lib/api/db/api.pack-pool"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Pools.List, label: "Pools" }

function rotation(pool: PackPoolPayload): string {
  if (pool.rotation_type === "none") return "Never, the same packs stay"

  const unit = pool.rotation_type === "weekly" ? "week" : "month"

  return pool.rotation_interval === 1 ? `Every ${unit}` : `Every ${pool.rotation_interval} ${unit}s`
}

export default function PoolPage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: pool } = useAdminItem(packPoolAdminFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"pool"} state={state} />

  const packs = pool.packs ?? []
  const rotates = pool.rotation_type !== "none"

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader
        actions={<ActiveBadge active={pool.is_active} />}
        back={BACK}
        description={pool.description}
        title={pool.name}
      />

      <div className={"mt-6"}>
        <AdminFields
          fields={[
            [ "Type", pool.banner_type === "featured" ? "Featured" : "Standard" ],
            [ "Opens", formatDateTime(pool.open_at) ],
            [ "Closes", formatDateTime(pool.close_at) ],
            [ "Changes packs", rotation(pool) ],
            ...(rotates
              ? [
                [ "Packs at once", pool.active_count ],
                [ "Next change", formatDateTime(pool.next_rotation_at) ],
                [ "Preview", pool.preview_days > 0 ? `${pool.preview_days} days before` : "Off" ],
              ] satisfies Array<[string, string | number]>
              : []),
            [ "Image", pool.image ? <AdminLink href={pool.image} key={"image"} /> : "None" ],
            [ "ID", <code className={"break-all text-xs text-zinc-400"} key={"id"}>{pool.id}</code> ],
          ]}
        />
      </div>

      <AdminSection title={`Packs (${packs.length})`}>
        {packs.length === 0
          ? <p className={"text-sm text-zinc-500"}>This pool has no packs yet.</p>
          : (
            <AdminRows>
              {packs.map((pack) => (
                <AdminRow
                  href={Admin.Packs.Detail(pack.id)}
                  image={pack.image}
                  key={pack.id}
                  note={`${pack.total_cards} cards${rotates && pack.rotation_order !== null ? `, turn ${pack.rotation_order}` : ""}`}
                  title={pack.name}
                />
              ))}
            </AdminRows>
          )}
      </AdminSection>

      <RecentChanges id={pool.id} resource={"pack-pool"} title={"History"} />
    </div>
  )
}
