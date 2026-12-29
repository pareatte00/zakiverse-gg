"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface AnimePayload {
  id:          string
  mal_id:      number
  title:       string
  synopsis:    string | null
  cover_image: string | null
}

export interface PaginationQuery {
  search?:   string
  page:      number
  page_size: number
}

export async function animeFindAll(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<AnimePayload[]>>({
    url:         "/v1/anime",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// Admin: also the anime without a pack in a pool
export async function animeAdminFindAll(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<AnimePayload[]>>({
    url:         "/v1/admin/anime",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function animeFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<AnimePayload>>({
    url:         `/v1/anime/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
