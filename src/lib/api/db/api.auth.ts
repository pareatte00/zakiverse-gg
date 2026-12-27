"use server"

import { Env } from "@/lib/const/const.env"
import { api, HttpResponse } from "./api"
import type { AccountMePayload } from "./api.account"

export interface AuthDiscordRequest {
  code: string
}

export interface AuthDiscordPayload {
  custom_token_id: string
  account:         AccountMePayload
}

export interface AuthNativeRequest {
  token_id: string
}

export async function authDiscord(param: AuthDiscordRequest) {
  return await api.post<HttpResponse<AuthDiscordPayload>>({
    url:        "/v1/auth/discord",
    data:       param,
    serviceKey: Env.systemServiceKey,
  })
}

export async function authNative(param: AuthNativeRequest) {
  return await api.post<HttpResponse<AccountMePayload>>({
    url:        "/v1/auth/native",
    data:       param,
    serviceKey: Env.systemServiceKey,
  })
}
