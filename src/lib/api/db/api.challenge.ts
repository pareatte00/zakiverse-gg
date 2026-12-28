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
  earned:    ChallengePayload[]
  /** Rewards that wait. */
  claimable: number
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
