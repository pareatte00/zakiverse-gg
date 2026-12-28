"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"
import type { PackPayload } from "./api.pack"

export interface InboxMessagePayload {
  id:          string
  title:       string
  body:        string
  /** With coins or tickets it is a gift. */
  coin:        number
  echo_ticket: number
  /** The packs that opened, for a message about new packs. */
  packs:       PackPayload[]
  is_read:     boolean
  is_claimed:  boolean
  /** The gift is gone after this. */
  expires_at:  string | null
  created_at:  string
}

/** A message as it was sent, for admins. */
export interface SentMessagePayload {
  id:          string
  /** Who got it, null for everybody. */
  username:    string | null
  title:       string
  body:        string
  coin:        number
  echo_ticket: number
  pack_ids:    string[]
  read_count:  number
  claim_count: number
  expires_at:  string | null
  created_at:  string
}

/** What the player has after a reward. */
export interface WalletPayload {
  coin:    number
  tickets: number
}

export async function inboxFindAll() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<InboxMessagePayload[]>>({
    url:         "/v1/inbox",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function inboxRead(ids: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<null>>({
    url:         "/v1/inbox/read",
    data:        { message_ids: ids },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function inboxClaim(ids: string[]) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<WalletPayload>>({
    url:         "/v1/inbox/claim",
    data:        { message_ids: ids },
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function inboxFindAllSent(query: { page: number, page_size: number }) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<SentMessagePayload[]>>({
    url:         "/v1/admin/inbox",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
