"use server"

import type { CardEvent } from "@/components/game/event-effect"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { PackConfig } from "./api.pack"

export type BannerType = "standard" | "featured"

export type RotationType = "none" | "daily" | "weekly" | "monthly"

export type RotationOrderMode = "auto" | "manual" | "random"

export interface PackPoolPackItem {
  /** Whether players have been told that it is open. */
  is_announced?:  boolean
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
}

export interface PackPoolPayload {
  id:                  string
  name:                string
  description:         string | null
  image:               string | null
  banner_type:         BannerType
  sort_order:          number
  is_active:           boolean
  open_at:             string | null
  close_at:            string | null
  active_count:        number
  rotation_type:       RotationType
  rotation_day:        number | null
  rotation_interval:   number
  rotation_hour:       number
  rotation_order_mode: RotationOrderMode
  next_rotation_at:    string | null
  last_rotated_at:     string | null
  packs?:              PackPoolPackItem[]
  created_at:          string
  updated_at:          string
}

export interface PackPoolFindAllQuery {
  search?:      string
  banner_type?: BannerType
  is_active?:   boolean
  page:         number
  page_size:    number
}

// User-facing: get active banners with their current packs
export async function packPoolFindActiveBanners() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPoolPayload[]>>({
    url:         "/v1/pack-pool/active",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: list all pools with filters
export async function packPoolFindAll(query: PackPoolFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPoolPayload[]>>({
    url:         "/v1/admin/pack-pool",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: one pool with all of its packs, not only the ones showing now
export async function packPoolAdminFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<PackPoolPayload>>({
    url:         `/v1/admin/pack-pool/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
