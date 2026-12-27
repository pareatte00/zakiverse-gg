/* eslint-disable @next/next/no-img-element */
"use client"

import { AdminFields, AdminLink, AdminPlaceholder, AdminSection } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RelatedCards } from "@/components/admin/card-grid"
import { RecentChanges } from "@/components/admin/changes"
import { animeFindOneById } from "@/lib/api/db/api.anime"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Anime.List, label: "Anime" }

export default function AnimePage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: anime } = useAdminItem(animeFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"anime"} state={state} />

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader back={BACK} title={anime.title} />

      <div className={"mt-6 flex flex-col items-start gap-6 sm:flex-row"}>
        {anime.cover_image && <img alt={""} className={"w-32 shrink-0 rounded-lg"} src={anime.cover_image} />}

        <div className={"w-full min-w-0 flex-1"}>
          <AdminFields
            fields={[
              [ "Synopsis", anime.synopsis || "None" ],
              [ "MyAnimeList", <AdminLink href={`https://myanimelist.net/anime/${anime.mal_id}`} key={"mal"} label={`#${anime.mal_id}`} /> ],
              [ "ID", <code className={"break-all text-xs text-zinc-400"} key={"id"}>{anime.id}</code> ],
            ]}
          />
        </div>
      </div>

      <AdminSection title={"Cards"}>
        <RelatedCards by={{ anime_id: anime.id }} />
      </AdminSection>

      <RecentChanges id={anime.id} resource={"anime"} title={"History"} />
    </div>
  )
}
