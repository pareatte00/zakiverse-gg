"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface AccountMePayload {
  id:             string
  username:       string
  /** False while the name is one the game made up. */
  is_name_chosen: boolean
  email:          string
  role:           string
}

export async function accountGetMe() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<AccountMePayload>>({
    url:         "/v1/account/me",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
