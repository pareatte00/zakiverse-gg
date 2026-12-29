"use client"

import { AdminListBody, AdminSearch, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRow, AdminRows } from "@/components/admin/admin-rows"
import { animeAdminFindAll } from "@/lib/api/db/api.anime"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"

const FILTERS = [ "search" ]

export default function AnimeListPage() {
  const list = useAdminList(animeAdminFindAll, { filters: FILTERS })

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"The anime that cards come from."} title={"Anime"} />

      <div className={"mt-6"}>
        <AdminSearch list={list} placeholder={"Search anime"} />
      </div>

      <AdminListBody list={list} noun={"anime"} plural={"anime"} skeleton={<RowsSkeleton />}>
        <AdminRows>
          {list.items.map((anime) => (
            <AdminRow
              href={Admin.Anime.Detail(anime.id)}
              image={anime.cover_image}
              key={anime.id}
              note={anime.synopsis}
              title={anime.title}
            />
          ))}
        </AdminRows>
      </AdminListBody>
    </div>
  )
}
