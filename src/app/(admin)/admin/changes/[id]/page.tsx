"use client"

import { AdminFields, AdminLink, AdminPlaceholder, formatDateTime } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ChangeDiff, resourceHref } from "@/components/admin/changes"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { changeFindOneById } from "@/lib/api/db/api.change"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { ChevronsUpDown } from "lucide-react"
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
                ? <AdminLink href={href} key={"item"} label={name} />
                : change.resource_name || "Several",
            ],
            [ "Admin", change.username ],
            [ "When", formatDateTime(change.created_at) ],
          ]}
        />
      </div>

      <ChangeDiff change={change} />

      <Collapsible className={"mt-8"}>
        <CollapsibleTrigger asChild>
          <Button className={"-ml-3 text-muted-foreground"} size={"sm"} variant={"ghost"}>
            What was sent to the API
            <ChevronsUpDown />
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <Card className={"mt-2 overflow-x-auto p-4"}>
            <pre className={"text-xs"}>{JSON.stringify(change.request, null, 2)}</pre>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
