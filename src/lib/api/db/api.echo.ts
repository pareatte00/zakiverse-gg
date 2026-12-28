"use server"

import type { CardEvent } from "@/components/game/event-effect"
import type { Rarity } from "@/components/game/game-card"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { CardConfig } from "./api.card"
import type { PackArt, PulledCardPayload } from "./api.pack"

export interface EchoCardPayload {
  card_id:  string
  name:     string
  image:    string
  config:   CardConfig
  rarity:   Rarity
  tag_name: string
  event:    CardEvent | null
  anime:    { title: string, cover_image: string | null }
}

export interface EchoPayload {
  id:          string
  /** Who opened the pack, null for the daily ones. */
  username:    string | null
  /** The game opens five packs a day for everybody. */
  is_daily:    boolean
  /** It holds a Zenith or Eternal. */
  is_big_pull: boolean
  pack:        PackArt
  cards:       EchoCardPayload[]
  is_picked:   boolean
  expires_at:  string
  created_at:  string
}

export interface EchoListPayload {
  echoes:           EchoPayload[]
  /** Each pick costs one. */
  tickets:          number
  /** Free tickets add up to this many; earned ones can go above it. */
  max_free_tickets: number
  /** When the next free ticket comes, null while the player has too many for it to add up. */
  next_ticket_at:   string | null
}

export interface EchoPickPayload {
  card:    PulledCardPayload
  coin:    number
  tickets: number
}

export async function echoFindAll() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<EchoListPayload>>({
    url:         "/v1/echo",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** The Zenith and Eternal cards of other players from the last days, also when their Echo Pick has ended. */
export async function echoFindBigPulls() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<EchoPayload[]>>({
    url:         "/v1/echo/big-pull",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** The spot is which of the cards was tapped, from 0. */
export async function echoPick(id: string, spot: number) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<EchoPickPayload>>({
    url:         `/v1/echo/${id}/pick`,
    data:        { spot },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
