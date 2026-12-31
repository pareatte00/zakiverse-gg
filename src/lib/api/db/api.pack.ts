"use server"

import type { CardEvent } from "@/components/game/event-effect"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { CardConfig } from "./api.card"

export interface PackConfig {
  rarity_rates: Record<string, number>
  pity?:        Record<string, number>
  /** For a player who owns every card. An event pack gives its own name instead. */
  title?:       string
}

export interface PackCardAnimePayload {
  title:       string
  cover_image: string | null
}

export interface PackCardPayload {
  id:            string
  card_id:       string
  weight:        number
  is_featured:   boolean
  featured_rate: number | null
  name:          string
  image:         string
  rarity:        string
  tag_name:      string | null
  event:         CardEvent | null
  is_owned?:     boolean
  level?:        number | null
  obtained_at?:  string | null
  anime:         PackCardAnimePayload
}

export interface PackPayload {
  /** Whether players have been told that it is open. */
  is_announced?:  boolean
  /** The pool it is in, only for the new packs of a message. */
  pool_name?:     string | null
  id:             string
  code:           string
  name:           string
  description:    string | null
  image:          string
  name_image:     string | null
  cards_per_pull: number
  sort_order:     number
  config:         PackConfig
  pool_id:        string | null
  rotation_order: number | null
  total_cards:    number
  /** Coins for opening one. */
  cost:           number
  /** The event most of its event cards share, null for a normal pack. */
  event:          CardEvent | null
  /** Player list only. */
  owned_cards?:   number
  cards?:         PackCardPayload[]
}

/** What it takes to draw a pack. */
export type PackArt = Pick<PackPayload, "id" | "code" | "name" | "image" | "cards_per_pull" | "total_cards">

export interface PackFindAllQuery {
  page:      number
  page_size: number
  search?:   string
  /** Packs with at least one card of the event. Player list only. */
  event?:    CardEvent
  /** true for packs with any event card, false for the rest. Player list only. */
  is_event?: boolean
  /** Only packs that can be opened now. Player list only. */
  is_open?:  boolean
}

export interface PackAdminFindAllQuery extends PackFindAllQuery {
  unassigned?: boolean
  pool_id?:    string
}

export interface LevelUpPayload {
  old_level: number
  new_level: number
}

export interface PulledCardPayload {
  card_id:      string
  rarity:       string
  is_new:       boolean
  is_pity:      boolean
  is_featured:  boolean
  name:         string
  image:        string
  config:       CardConfig
  tag_name:     string
  event:        CardEvent | null
  favorite:     number
  anime:        PackCardAnimePayload
  level_up:     LevelUpPayload | null
  coins_gained: number | null
}

export interface PullBalancePayload {
  coin:        number
  coin_spent:  number
  coin_gained: number
}

export interface PullResultPayload {
  cards:   PulledCardPayload[]
  balance: PullBalancePayload
}

export interface PityInfoPayload {
  rarity:    string
  counter:   number
  threshold: number
}

export interface PullHistoryPayload {
  id:          string
  pack_id:     string
  card_id:     string
  card_name:   string
  card_image:  string
  tag_name:    string | null
  event:       CardEvent | null
  rarity:      string
  is_pity:     boolean
  is_featured: boolean
  is_new:      boolean
  pulled_at:   string
  anime:       PackCardAnimePayload
}

export interface PaginationQuery {
  page:      number
  page_size: number
}

export async function packFindAll(query: PackFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPayload[]>>({
    url:         "/v1/pack",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: list all packs with filters
export async function packAdminFindAll(query: PackAdminFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPayload[]>>({
    url:         "/v1/admin/pack",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function packAdminFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPayload>>({
    url:         `/v1/admin/pack/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function packFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPayload>>({
    url:         `/v1/pack/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** How many packs one opening goes through. */
export type PackCount = 1 | 10

export async function packPull(id: string, packs: PackCount) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<PullResultPayload>>({
    url:         `/v1/pack/${id}/pull`,
    data:        { packs },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function packGetPityInfo(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PityInfoPayload[]>>({
    url:         `/v1/pack/${id}/pity`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function packGetPullHistory(id: string, query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PullHistoryPayload[]>>({
    url:         `/v1/pack/${id}/history`,
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
