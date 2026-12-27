"use client"

import { ActiveBadge } from "@/components/admin/admin-detail"
import { AdminListBody, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { checkInPlanFindAll } from "@/lib/api/db/api.check-in"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"
import { capitalize } from "@/lib/utils"

export default function CheckInsPage() {
  const list = useAdminList(checkInPlanFindAll)

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"The rewards players collect by coming back."} title={"Check-ins"} />

      <AdminListBody list={list} noun={"check-in plan"} skeleton={<RowsSkeleton />}>
        <AdminRows>
          {list.items.map((plan) => (
            <AdminRow
              badge={<ActiveBadge active={plan.is_active} />}
              href={Admin.CheckIns.Detail(plan.id)}
              key={plan.id}
              note={capitalize(plan.type)}
              title={plan.name}
            />
          ))}
        </AdminRows>
      </AdminListBody>
    </div>
  )
}
