"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export type MissionCode = "login" | "open_1" | "open_2" | "echo_pick" | "all"

export interface MissionPayload {
  code:       MissionCode
  goal:       number
  progress:   number
  reward:     number
  is_claimed: boolean
}

export interface MissionListPayload {
  missions:  MissionPayload[]
  resets_at: string
}

export interface MissionClaimPayload {
  mission: MissionPayload
  balance: { coin: number }
}

export async function missionFindAll() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<MissionListPayload>>({
    url:         "/v1/mission",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function missionClaim(code: MissionCode) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<MissionClaimPayload>>({
    url:         `/v1/mission/${code}/claim`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
