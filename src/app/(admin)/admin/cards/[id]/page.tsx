"use client"

import { AdminFields, AdminLink, AdminPlaceholder } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RecentChanges } from "@/components/admin/changes"
import { EventBadge } from "@/components/admin/event-badge"
import { GameCard } from "@/components/game/game-card"
import { cardFindOneById } from "@/lib/api/db/api.card"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import Link from "next/link"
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
            [ "Anime", <Link className={"text-amber-400 hover:underline"} href={Admin.Anime.Detail(card.anime.id)} key={"anime"}>{card.anime.title}</Link> ],
            [
              "Tag",
              card.tag_id
                ? <Link className={"text-amber-400 hover:underline"} href={Admin.Tags.Detail(card.tag_id)} key={"tag"}>{card.tag_name}</Link>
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
            [ "ID", <code className={"break-all text-xs text-zinc-400"} key={"id"}>{card.id}</code> ],
          ]}
        />
      </div>

      <RecentChanges id={card.id} resource={"card"} title={"History"} />
    </div>
  )
}
