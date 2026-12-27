"use client"

import { AdminFields, AdminSection, formatDateTime } from "@/components/admin/admin-detail"
import { RowsSkeleton } from "@/components/admin/admin-list"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { changeFindAll, type ChangeDetailPayload, type ChangePayload, type ChangeResource } from "@/lib/api/db/api.change"
import { Admin } from "@/lib/const/const.url"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

const HISTORY_SIZE = 10
const DOTS: Record<ChangePayload["method"], string> = {
  POST:   "bg-emerald-400",
  PUT:    "bg-amber-400",
  DELETE: "bg-red-400",
}

export const RESOURCE_LABELS: Record<ChangeResource, string> = {
  card:            "Cards",
  "card-tag":      "Tags",
  anime:           "Anime",
  pack:            "Packs",
  "pack-pool":     "Pools",
  "check-in-plan": "Check-ins",
  account:         "Players",
}

/** The page of what changed; null for a player, who has none here. */
export function resourceHref(resource: ChangeResource, id: string): string | null {
  switch (resource) {
    case "card": return Admin.Cards.Detail(id)
    case "card-tag": return Admin.Tags.Detail(id)
    case "anime": return Admin.Anime.Detail(id)
    case "pack": return Admin.Packs.Detail(id)
    case "pack-pool": return Admin.Pools.Detail(id)
    case "check-in-plan": return Admin.CheckIns.Detail(id)
    default: return null
  }
}

export function ChangeRows({ changes }: { changes: ChangePayload[] }) {
  return (
    <AdminRows>
      {changes.map((change) => (
        <AdminRow
          href={Admin.Changes.Detail(change.id)}
          key={change.id}
          mark={<span className={cn("size-2 shrink-0 rounded-full", DOTS[change.method])} />}
          note={`${change.username}, ${formatDateTime(change.created_at)}`}
          title={(
            <>
              {change.action}
              {change.resource_name && <span className={"text-muted-foreground"}>: {change.resource_name}</span>}
            </>
          )}
        />
      ))}
    </AdminRows>
  )
}

/** The latest changes of one item, or of everything. */
export function RecentChanges({ title, resource, id }: { title: string, resource?: ChangeResource, id?: string }) {
  const [ changes, setChanges ] = useState<ChangePayload[] | "failed" | null>(null)

  useEffect(() => {
    let current = true

    void changeFindAll({ page: 1, page_size: HISTORY_SIZE, resource, resource_id: id }).then(({ response, status }) => {
      if (current) setChanges(status < 400 ? response?.payload ?? [] : "failed")
    })

    return () => {
      current = false
    }
  }, [ resource, id ])

  return (
    <AdminSection title={title}>
      {changes === null
        ? <RowsSkeleton />
        : changes === "failed"
          ? <p className={"text-sm text-muted-foreground"}>Could not load the history. Reload the page to try again.</p>
          : changes.length === 0
            ? <p className={"text-sm text-muted-foreground"}>No changes recorded yet.</p>
            : <ChangeRows changes={changes} />}
    </AdminSection>
  )
}

interface DiffRow {
  label: string
  from:  unknown
  to:    unknown
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function words(key: string): string {
  return key.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase())
}

function show(value: unknown): string {
  if (value === undefined || value === null || value === "") return "Empty"
  if (typeof value === "boolean") return value ? "Yes" : "No"

  if (isObject(value)) {
    return Object.entries(value)
      .filter(([ key, inner ]) => key !== "name" && inner !== null)
      .map(([ key, inner ]) => `${words(key)}: ${show(inner)}`)
      .join(", ") || "Yes"
  }

  return Array.isArray(value) ? value.map(show).join("; ") : String(value)
}

/** One row a field; the cards of a pack and the packs of a pool get one each. */
function diffRows(before: Record<string, unknown>, after: Record<string, unknown>): DiffRow[] {
  return [ ...new Set([ ...Object.keys(before), ...Object.keys(after) ]) ].flatMap((key) => {
    const from = before[key]
    const to = after[key]

    if (!isObject(from) && !isObject(to)) return [ { label: words(key), from, to } ]

    const fromParts = isObject(from) ? from : {}
    const toParts = isObject(to) ? to : {}

    return [ ...new Set([ ...Object.keys(fromParts), ...Object.keys(toParts) ]) ].map((part) => {
      const named = toParts[part] ?? fromParts[part]
      const name = isObject(named) && typeof named.name === "string" ? named.name : words(part)

      return { label: `${words(key)}: ${name}`, from: fromParts[part], to: toParts[part] }
    })
  })
}

export function ChangeDiff({ change }: { change: ChangeDetailPayload }) {
  const { before, after } = change
  const rows = diffRows(before ?? {}, after ?? {})

  if (rows.length === 0) return null

  return (
    <AdminSection title={before && after ? "What changed" : before ? "What was deleted" : "What was created"}>
      <AdminFields
        fields={rows.map((row) => [
          row.label,
          before && after
            ? (
              <div className={"space-y-0.5"} key={"values"}>
                <p className={"text-red-300/80"}>
                  <span className={"text-muted-foreground"}>Before: </span>
                  {show(row.from)}
                </p>

                <p className={"text-emerald-300"}>
                  <span className={"text-muted-foreground"}>After: </span>
                  {show(row.to)}
                </p>
              </div>
            )
            : show(before ? row.from : row.to),
        ])}
      />
    </AdminSection>
  )
}
