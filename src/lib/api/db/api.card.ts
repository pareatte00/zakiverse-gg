"use server"

import type { CardEvent } from "@/components/game/event-effect"
import type { Rarity } from "@/components/game/game-card"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { AnimePayload } from "./api.anime"

export interface CardConfig {
  background_image?: string
}

export interface CardPackPayload {
  id:   string
  name: string
}

export interface CardPayload {
  id:        string
  mal_id:    number
  rarity:    Rarity
  name:      string
  image:     string
  config:    CardConfig
  tag_id:    string | null
  tag_name:  string | null
  event:     CardEvent | null
  favorite:  number
  is_owned?: boolean
  level?:    number | null
  /** The packs that hold the card. Player list only. */
  packs?:    CardPackPayload[]
  anime:     AnimePayload
}

export interface PaginationQuery {
  page:      number
  page_size: number
}

export type CardSortField = "name" | "rarity" | "favorite" | "obtained_at" | "level"

export type CardSortOrder = "asc" | "desc"

export interface CardFindAllQuery extends PaginationQuery {
  search?:         string
  rarity?:         Rarity
  tag_id?:         string
  anime_id?:       string
  /** The cards in the packs of this pool. Player list only. */
  pool_id?:        string
  /** true for cards the player has, false for the missing ones. Player list only. */
  owned?:          boolean
  /** Player list only. */
  event?:          CardEvent
  /** true for the cards of any event, false for the rest. Player list only. */
  is_event?:       boolean
  sort_by?:        CardSortField
  sort_direction?: CardSortOrder
}

export async function cardFindAll(query: CardFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardPayload[]>>({
    url:         "/v1/card",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: also the cards of packs in no pool
export async function cardAdminFindAll(query: CardFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardPayload[]>>({
    url:         "/v1/admin/card",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export interface CardPrizePayload {
  /** Coins for a card at the top level, by rarity. */
  prizes:   Record<Rarity, number>
  /** Cards at the top level whose prize was not claimed. */
  card_ids: string[]
  /** What those pay together. */
  coin:     number
}

export async function cardFindPrizes() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardPrizePayload>>({
    url:         "/v1/card/prize",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Claims every prize that is ready, and answers with the coins the player has now. */
export async function cardClaimPrizes() {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<{ coin: number }>>({
    url:         "/v1/card/prize/claim",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function cardFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardPayload>>({
    url:         `/v1/card/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
