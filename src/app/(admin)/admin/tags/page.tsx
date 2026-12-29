"use client"

import { formatDateTime } from "@/components/admin/admin-detail"
import { AdminListBody, AdminSearch, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { EventBadge } from "@/components/admin/event-badge"
import { cardTagAdminFindAll } from "@/lib/api/db/api.card-tag"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"

const FILTERS = [ "search" ]

export default function TagsPage() {
  const list = useAdminList(cardTagAdminFindAll, { filters: FILTERS })

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"A tag groups cards, and gives them an event look."} title={"Tags"} />

      <div className={"mt-6"}>
        <AdminSearch list={list} placeholder={"Search tags"} />
      </div>

      <AdminListBody list={list} noun={"tag"} skeleton={<RowsSkeleton />}>
        <AdminRows>
          {list.items.map((tag) => (
            <AdminRow
              badge={tag.event && <EventBadge event={tag.event} />}
              href={Admin.Tags.Detail(tag.id)}
              key={tag.id}
              note={`Updated ${formatDateTime(tag.updated_at)}`}
              title={tag.name}
            />
          ))}
        </AdminRows>
      </AdminListBody>
    </div>
  )
}
