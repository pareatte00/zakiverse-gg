"use client"

import { AdminFields, AdminId, AdminLink, AdminPlaceholder } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RecentChanges } from "@/components/admin/changes"
import { EventBadge } from "@/components/admin/event-badge"
import { GameCard } from "@/components/game/game-card"
import { cardFindOneById } from "@/lib/api/db/api.card"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Cards.List, label: "Cards" }

export default function CardPage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: card } = useAdminItem(cardFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"card"} state={state} />

  const background = card.config.background_image

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader back={BACK} description={card.anime.title} title={card.name} />

      <div className={"mt-6 grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]"}>
        <div className={"mx-auto w-full max-w-[260px]"}>
          <GameCard
            anime={card.anime.title}
            backgroundImage={background}
            event={card.event}
            image={card.image}
            name={card.name}
            rarity={card.rarity}
            tag={card.tag_name ?? undefined}
          />
        </div>

        <AdminFields
          fields={[
            [ "Rarity", <span className={RARITY_COLORS[card.rarity].text} key={"rarity"}>{RARITY_COLORS[card.rarity].label}</span> ],
            [ "Anime", <AdminLink href={Admin.Anime.Detail(card.anime.id)} key={"anime"} label={card.anime.title} /> ],
            [
              "Tag",
              card.tag_id
                ? <AdminLink href={Admin.Tags.Detail(card.tag_id)} key={"tag"} label={card.tag_name ?? "Open it"} />
                : "None",
            ],
            [ "Event look", card.event ? <EventBadge event={card.event} key={"event"} /> : "None" ],
            [ "Favorites", card.favorite.toLocaleString("en-US") ],
            [ "Image", <AdminLink href={card.image} key={"image"} /> ],
            [
              "Background",
              !background
                ? "None"
                : background === card.image
                  ? "Same as the image, blurred"
                  : <AdminLink href={background} key={"background"} />,
            ],
            [ "MyAnimeList", <AdminLink href={`https://myanimelist.net/character/${card.mal_id}`} key={"mal"} label={`#${card.mal_id}`} /> ],
            [ "ID", <AdminId id={card.id} key={"id"} /> ],
          ]}
        />
      </div>

      <RecentChanges id={card.id} resource={"card"} title={"History"} />
    </div>
  )
}
