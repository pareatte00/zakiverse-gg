"use server"

import type { CardEvent } from "@/components/game/event-effect"
import type { Rarity } from "@/components/game/game-card"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { CardConfig } from "./api.card"
import type { ChallengePayload } from "./api.challenge"
import type { PackPayload } from "./api.pack"

export interface ArtPayload {
  /** card:<id>, pack:<id>, or the code of one of our own. */
  code:  string
  /** null for one of our own. */
  image: string | null
}

/** none: strangers. sent: they have not answered. asked: the player has not answered. */
export type FriendStatus = "none" | "friend" | "sent" | "asked"

/** How players see each other. */
export interface PlayerPayload {
  /** The account id. */
  id:                string
  username:          string
  /** The picture they sign in with. */
  picture:           ArtPayload | null
  /** A rarity, an event, or the code of one of our own. */
  frame:             string
  title:             { code: string, label: string, icon: string } | null
  showcase_card_ids: string[]
}

export interface CollectionCardPayload {
  id:       string
  name:     string
  image:    string
  config:   CardConfig
  rarity:   Rarity
  tag_name: string
  event:    CardEvent | null
  favorite: number
  anime:    { title: string, cover_image: string | null }
  /** null when the player does not have it. */
  level:    number | null
}

export interface CollectionPackPayload extends PackPayload {
  owned_cards: number
  card_ids:    string[]
}

export interface CollectionPayload {
  /** Every card players can get, once. */
  cards: CollectionCardPayload[]
  packs: CollectionPackPayload[]
}

export interface CountPayload {
  have:  number
  total: number
}

export interface ProfilePayload extends PlayerPayload {
  bio:            string
  cover:          ArtPayload | null
  /** Up to 3, the same card may be in it more than once. */
  showcase_cards: CollectionCardPayload[]
  /** The spot of each of those cards, from 0. Spots may stay empty. */
  showcase_spots: number[]
  /** The 3 rarest. */
  best_cards:     CollectionCardPayload[]
  counts:         Record<"cards" | "challenges" | "pictures" | "covers" | "frames" | "titles", CountPayload>
  /** The cards split by rarity. */
  rarities:       Record<Rarity, CountPayload>
  /** The rarities and events they have the frame of. */
  frames:         string[]
  claimable:      number
  /** What they are to the player who asks. */
  status:         FriendStatus
}

/** Only what is sent changes, null takes something off. */
export interface UpdateProfileRequest {
  username?:          string
  bio?:               string
  /** null is an empty spot. */
  showcase_card_ids?: (string | null)[]
  picture?:           string | null
  cover?:             string | null
  frame?:             string | null
  title?:             string | null
}

export async function profileGetMe() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ProfilePayload>>({
    url:         "/v1/profile/me",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function profileUpdateMe(param: UpdateProfileRequest) {
  const token = await findCookie(Cookie.accessToken)

  return await api.put<HttpResponse<ProfilePayload>>({
    url:         "/v1/profile/me",
    data:        param,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** By account id or name. */
export async function profileFindOne(identifier: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ProfilePayload>>({
    url:         `/v1/profile/${encodeURIComponent(identifier)}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function profileFindCollection(identifier: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CollectionPayload>>({
    url:         `/v1/profile/${encodeURIComponent(identifier)}/collection`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function profileFindChallenges(identifier: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ChallengePayload[]>>({
    url:         `/v1/profile/${encodeURIComponent(identifier)}/challenge`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
