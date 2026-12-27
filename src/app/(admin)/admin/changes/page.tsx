"use client"

import { AdminListBody, AdminSearch, AdminSelect, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ChangeRows, RESOURCE_LABELS } from "@/components/admin/changes"
import { changeFindAll } from "@/lib/api/db/api.change"
import { useAdminList } from "@/lib/hook/use-admin-data"

const FILTERS = [ "search", "resource" ]
const RESOURCES = [ { value: "", label: "Everything" }, ...Object.entries(RESOURCE_LABELS).map(([ value, label ]) => ({ value, label })) ]

export default function ChangesPage() {
  const list = useAdminList(changeFindAll, { filters: FILTERS })

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"What each admin created, updated and deleted."} title={"Change history"} />

      <div className={"mt-6 flex flex-wrap gap-2"}>
        <AdminSearch list={list} placeholder={"Search by item or admin"} />
        <AdminSelect label={"What changed"} options={RESOURCES} value={list.filter("resource")} onChange={(resource) => list.setFilters({ resource })} />
      </div>

      <AdminListBody list={list} noun={"change"} skeleton={<RowsSkeleton />}>
        <ChangeRows changes={list.items} />
      </AdminListBody>
    </div>
  )
}
