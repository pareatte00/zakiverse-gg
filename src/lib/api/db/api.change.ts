"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export type ChangeResource = "account" | "anime" | "card" | "card-tag" | "check-in-plan" | "pack" | "pack-pool"

export interface ChangePayload {
  id:            string
  account_id:    string
  username:      string
  action:        string
  method:        "POST" | "PUT" | "DELETE"
  resource:      ChangeResource
  resource_id:   string | null
  resource_name: string
  created_at:    string
}

export interface ChangeDetailPayload extends ChangePayload {
  request: Record<string, unknown>
  before:  Record<string, unknown> | null
  after:   Record<string, unknown> | null
}

export interface ChangeFindAllQuery {
  page:         number
  page_size:    number
  search?:      string
  resource?:    ChangeResource
  resource_id?: string
}

export async function changeFindAll(query: ChangeFindAllQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ChangePayload[]>>({
    url:         "/v1/admin/change",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function changeFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<ChangeDetailPayload>>({
    url:         `/v1/admin/change/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
