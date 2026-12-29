"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { FriendStatus, PlayerPayload } from "./api.profile"

export interface FriendPayload extends PlayerPayload {
  status: FriendStatus
}

/** Friends, and requests from and to the player. */
export async function friendFindAll() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<FriendPayload[]>>({
    url:         "/v1/friend",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Every other player, or those with the text in their name, 20 at a time. */
export async function friendSearch(search: string, page: number) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<FriendPayload[]>>({
    url:         "/v1/friend/search",
    params:      { search: search || undefined, page },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Asks to be friends, or accepts if they asked already. */
export async function friendAdd(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<null>>({
    url:         `/v1/friend/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

/** Removes a friend, declines a request or takes one back. */
export async function friendRemove(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.delete<HttpResponse<null>>({
    url:         `/v1/friend/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
