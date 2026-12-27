"use client"

import { ActiveBadge, AdminFields, AdminId, AdminPlaceholder, AdminSection, formatDateTime } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RecentChanges } from "@/components/admin/changes"
import { checkInPlanFindOneById } from "@/lib/api/db/api.check-in"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { capitalize, capitalizedSnakeCase } from "@/lib/utils"
import { useParams } from "next/navigation"

const BACK = { href: Admin.CheckIns.List, label: "Check-ins" }

export default function CheckInPage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: plan } = useAdminItem(checkInPlanFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"check-in plan"} state={state} />

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader
        actions={<ActiveBadge active={plan.is_active} />}
        back={BACK}
        description={plan.description}
        title={plan.name}
      />

      <div className={"mt-6"}>
        <AdminFields
          fields={[
            [ "Code", plan.code ],
            [ "Type", capitalize(plan.type) ],
            [ "Resets", capitalizedSnakeCase(plan.reset_policy) ],
            [ "Interval", plan.interval ],
            [ "Max claims", plan.max_claims ],
            [ "Starts", formatDateTime(plan.starts_at) ],
            [ "Ends", formatDateTime(plan.ends_at) ],
            [ "ID", <AdminId id={plan.id} key={"id"} /> ],
          ]}
        />
      </div>

      <AdminSection title={"Rewards"}>
        {plan.rewards.length === 0
          ? <p className={"text-sm text-muted-foreground"}>This plan gives nothing yet.</p>
          : (
            <AdminFields
              fields={plan.rewards.map((reward, i) => [
                reward.day ? `Day ${reward.day}` : `Reward ${i + 1}`,
                `${reward.amount.toLocaleString("en-US")} ${reward.type}`,
              ])}
            />
          )}
      </AdminSection>

      <RecentChanges id={plan.id} resource={"check-in-plan"} title={"History"} />
    </div>
  )
}
