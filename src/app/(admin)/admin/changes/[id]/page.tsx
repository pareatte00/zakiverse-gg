"use client"

import { AdminFields, AdminPlaceholder, formatDateTime } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ChangeDiff, resourceHref } from "@/components/admin/changes"
import { changeFindOneById } from "@/lib/api/db/api.change"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import Link from "next/link"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Changes.List, label: "Change history" }

export default function ChangePage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: change } = useAdminItem(changeFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"change"} state={state} />

  const href = change.resource_id && change.method !== "DELETE" ? resourceHref(change.resource, change.resource_id) : null
  const name = change.resource_name || "Open it"

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader back={BACK} title={change.action} />

      <div className={"mt-6"}>
        <AdminFields
          fields={[
            [
              "Item",
              href
                ? <Link className={"text-amber-400 hover:underline"} href={href} key={"item"}>{name}</Link>
                : change.resource_name || "Several",
            ],
            [ "Admin", change.username ],
            [ "When", formatDateTime(change.created_at) ],
          ]}
        />
      </div>

      <ChangeDiff change={change} />

      <details className={"mt-8 text-sm"}>
        <summary className={"cursor-pointer text-zinc-500 hover:text-zinc-300"}>What was sent to the API</summary>

        <pre className={"mt-3 overflow-x-auto rounded-xl border border-zinc-800/60 bg-zinc-900/60 p-4 text-xs text-zinc-300"}>
          {JSON.stringify(change.request, null, 2)}
        </pre>
      </details>
    </div>
  )
}
