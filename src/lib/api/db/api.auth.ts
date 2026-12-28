"use server"

import { Env } from "@/lib/const/const.env"
import { api, HttpResponse } from "./api"
import type { AccountMePayload } from "./api.account"

export interface AuthNativeRequest {
  token_id: string
}

export async function authNative(param: AuthNativeRequest) {
  return await api.post<HttpResponse<AccountMePayload>>({
    url:        "/v1/auth/native",
    data:       param,
    serviceKey: Env.systemServiceKey,
  })
}
