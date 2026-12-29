"use server"

import type { CardEvent } from "@/components/game/event-effect"
import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface CardTagPayload {
  id:         string
  name:       string
  event:      CardEvent | null
  created_at: string
  updated_at: string
}

export interface PaginationQuery {
  page:      number
  page_size: number
  search?:   string
}

export async function cardTagFindAll(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardTagPayload[]>>({
    url:         "/v1/card-tag",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: also the tags without a pack in a pool
export async function cardTagAdminFindAll(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardTagPayload[]>>({
    url:         "/v1/admin/card-tag",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function cardTagFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CardTagPayload>>({
    url:         `/v1/admin/card-tag/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
