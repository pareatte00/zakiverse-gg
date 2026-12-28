"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface PushSubscribeRequest {
  endpoint: string
  p256dh:   string
  auth:     string
}

export async function pushFindKey() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<{ public_key: string }>>({
    url:         "/v1/push/key",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function pushSubscribe(param: PushSubscribeRequest) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<null>>({
    url:         "/v1/push/subscription",
    data:        param,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function pushUnsubscribe(endpoint: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.delete<HttpResponse<null>>({
    url:         "/v1/push/subscription",
    data:        { endpoint },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
