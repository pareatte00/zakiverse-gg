"use client"

import { AdminPlaceholder, AdminSection } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RelatedCards } from "@/components/admin/card-grid"
import { RecentChanges } from "@/components/admin/changes"
import { EventBadge } from "@/components/admin/event-badge"
import { cardTagFindOneById } from "@/lib/api/db/api.card-tag"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Tags.List, label: "Tags" }

export default function TagPage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: tag } = useAdminItem(cardTagFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"tag"} state={state} />

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader
        actions={tag.event && <EventBadge event={tag.event} />}
        back={BACK}
        description={tag.event ? "Every card with this tag gets the event look." : "Cards with this tag have no event look."}
        title={tag.name}
      />

      <AdminSection title={"Cards"}>
        <RelatedCards by={{ tag_id: tag.id }} />
      </AdminSection>

      <RecentChanges id={tag.id} resource={"card-tag"} title={"History"} />
    </div>
  )
}
