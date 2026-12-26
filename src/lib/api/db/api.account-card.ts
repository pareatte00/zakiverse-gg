"use server"

import { Env } from "@/lib/const/const.env"
import { Cookie } from "@/lib/const/const.cookie"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface AccountCardPayload {
  id:          string
  account_id:  string
  card_id:     string
  level:       number
  obtained_at: string
}

export interface AddCardRequest {
  account_id: string
  card_id:    string
}

export interface RemoveCardRequest {
  account_id: string
  card_id:    string
}

export interface PaginationQuery {
  page:      number
  page_size: number
}

export async function accountCardFindMyCards(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<AccountCardPayload[]>>({
    url:         "/v1/account/me/card",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function accountCardAddCard(param: AddCardRequest) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<AccountCardPayload>>({
    url:         `/v1/admin/account/${param.account_id}/card`,
    data:        { card_id: param.card_id },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function accountCardRemoveCard(param: RemoveCardRequest) {
  const token = await findCookie(Cookie.accessToken)

  return await api.delete<HttpResponse<void>>({
    url:         `/v1/admin/account/${param.account_id}/card/${param.card_id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
