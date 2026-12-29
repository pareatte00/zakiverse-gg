"use client"

import { AdminListBody, GridSkeleton } from "@/components/admin/admin-list"
import type { CardEvent } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { cardAdminFindAll, type CardPayload } from "@/lib/api/db/api.card"
import { Admin } from "@/lib/const/const.url"
import { useAdminList } from "@/lib/hook/use-admin-data"
import Link from "next/link"
import type { ReactNode } from "react"

export interface GridCard {
  id:               string
  name:             string
  image:            string
  backgroundImage?: string
  rarity:           Rarity
  anime:            string
  tag:              string | null
  event:            CardEvent | null
  note?:            ReactNode
}

export function toGridCard(card: CardPayload): GridCard {
  return {
    id:              card.id,
    name:            card.name,
    image:           card.image,
    backgroundImage: card.config.background_image,
    rarity:          card.rarity,
    anime:           card.anime.title,
    tag:             card.tag_name,
    event:           card.event,
  }
}

export function CardGrid({ cards }: { cards: GridCard[] }) {
  return (
    <div className={"grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4"}>
      {cards.map((card) => (
        <Link aria-label={card.name} className={"block"} href={Admin.Cards.Detail(card.id)} key={card.id}>
          <GameCard
            noModal
            static
            anime={card.anime}
            backgroundImage={card.backgroundImage}
            event={card.event}
            image={card.image}
            name={card.name}
            rarity={card.rarity}
            tag={card.tag ?? undefined}
          />

          {card.note && <p className={"mt-2 text-center text-xs text-muted-foreground"}>{card.note}</p>}
        </Link>
      ))}
    </div>
  )
}

type RelatedCardsBy = { tag_id: string } | { anime_id: string }

/** Every card with one tag or from one anime. */
export function RelatedCards({ by }: { by: RelatedCardsBy }) {
  const list = useAdminList(cardAdminFindAll, { fixed: { ...by, sort_by: "favorite", sort_direction: "desc" }})

  return (
    <AdminListBody list={list} noun={"card"} skeleton={<GridSkeleton />}>
      <CardGrid cards={list.items.map(toGridCard)} />
    </AdminListBody>
  )
}
