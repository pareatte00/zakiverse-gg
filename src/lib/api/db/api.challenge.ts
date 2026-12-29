"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { WalletPayload } from "./api.inbox"

export interface ChallengePayload {
  code:        string
  group:       string
  label:       string
  /** What to do for it. */
  how:         string
  icon:        string
  /** For one that gives more than its title. */
  gives:       "frame" | "cover" | "picture" | null
  progress:    number
  goal:        number
  coin:        number
  echo_ticket: number
  is_earned:   boolean
  is_claimed:  boolean
}

export interface ChallengeCheckPayload {
  /** Done since the last check. */
  earned:      ChallengePayload[]
  /** Rewards that wait. */
  claimable:   number
  /** Cards at the top level with a prize that waits. */
  card_prizes: number
  /** Sets that the player has every card of and did not solve. */
  ready_sets:  number
}

/** What a player may know about a set of cards that belong together. The API never says which cards they are. */
export interface SetPayload {
  /** The code of its challenge. */
  code:      string
  title:     string
  /** For one that gives more than its title. */
  gives:     "frame" | "cover" | "picture" | null
  /** null when it crosses anime, which is for the player to find out. */
  anime:     { id: string, title: string } | null
  size:      number
  /** How many of its cards the player has. */
  owned:     number
  is_solved: boolean
  /** Names the player paid to know. */
  hints:     string[]
  can_hint:  boolean
}

export interface SetsPayload {
  hint_price: number
  sets:       SetPayload[]
}

export async function challengeFindAll() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ChallengePayload[]>>({
    url:         "/v1/challenge",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Saves what is done by now. The codes are the ones only the website can see. */
export async function challengeCheck(codes: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<ChallengeCheckPayload>>({
    url:         "/v1/challenge/check",
    data:        { codes },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function challengeClaim(codes: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<WalletPayload & { codes: string[] }>>({
    url:         "/v1/challenge/claim",
    data:        { codes },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function challengeFindSets() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<SetsPayload>>({
    url:         "/v1/challenge/set",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Only exactly the cards of a set solve it. */
export async function challengeTrySet(code: string, cardIds: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<{ is_solved: boolean, belong: number }>>({
    url:         `/v1/challenge/set/${encodeURIComponent(code)}/try`,
    data:        { card_ids: cardIds },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Pays for the name of one card. The chosen cards are sent along, so it is never one of them. */
export async function challengeBuyHint(code: string, cardIds: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<Pick<SetPayload, "hints" | "can_hint"> & { coin: number }>>({
    url:         `/v1/challenge/set/${encodeURIComponent(code)}/hint`,
    data:        { card_ids: cardIds },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
