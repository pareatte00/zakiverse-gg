"use client"

import { AdminListBody, AdminSearch, AdminSelect, GridSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CardGrid, toGridCard } from "@/components/admin/card-grid"
import { cardAdminFindAll } from "@/lib/api/db/api.card"
import { cardTagAdminFindAll, type CardTagPayload } from "@/lib/api/db/api.card-tag"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"
import { useAdminList } from "@/lib/hook/use-admin-data"
import { useEffect, useState } from "react"

const FILTERS = [ "search", "rarity", "tag_id", "sort_by", "sort_direction" ]
const SORTS = [
  { value: "", label: "Name A to Z" },
  { value: "name desc", label: "Name Z to A" },
  { value: "favorite desc", label: "Most favorites" },
  { value: "rarity desc", label: "Rarest first" },
  { value: "rarity asc", label: "Most common first" },
]

export default function CardsPage() {
  const list = useAdminList(cardAdminFindAll, { filters: FILTERS })
  const [ tags, setTags ] = useState<CardTagPayload[]>([])

  useEffect(() => {
    void cardTagAdminFindAll({ page: 1, page_size: 100 }).then(({ response }) => setTags(response?.payload ?? []))
  }, [])

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"Every card in the game."} title={"Cards"} />

      <div className={"mt-6 flex flex-wrap gap-2"}>
        <AdminSearch list={list} placeholder={"Search by card or anime"} />

        <AdminSelect
          label={"Rarity"}
          options={[ { value: "", label: "All rarities" }, ...RARITIES.map((r) => ({ value: r, label: RARITY_COLORS[r].label })) ]}
          value={list.filter("rarity")}
          onChange={(rarity) => list.setFilters({ rarity })}
        />

        <AdminSelect
          label={"Tag"}
          options={[ { value: "", label: "All tags" }, ...tags.map((tag) => ({ value: tag.id, label: tag.name })) ]}
          value={list.filter("tag_id")}
          onChange={(tag_id) => list.setFilters({ tag_id })}
        />

        <AdminSelect
          label={"Sort"}
          options={SORTS}
          value={`${list.filter("sort_by")} ${list.filter("sort_direction")}`.trim()}
          onChange={(sort) => {
            const [ sort_by = "", sort_direction = "" ] = sort.split(" ")

            list.setFilters({ sort_by, sort_direction })
          }}
        />
      </div>

      <AdminListBody list={list} noun={"card"} skeleton={<GridSkeleton />}>
        <CardGrid cards={list.items.map(toGridCard)} />
      </AdminListBody>
    </div>
  )
}
