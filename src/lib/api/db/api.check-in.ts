"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

// --- Types ---

export type CheckInType = "recurring" | "streak" | "calendar"

export type CheckInResetPolicy = "rolling" | "daily_reset" | "weekly_reset" | "monthly_reset"

export interface CheckInStatus {
  can_claim:     boolean
  next_claim_at: string | null
  streak:        number
  claim_count:   number
}

export interface CheckInReward {
  claim?:       string
  day?:         number
  type:         string
  amount:       number
  /** Echo tickets on top of the amount. */
  echo_ticket?: number
}

export interface CheckInPlanPayload {
  id:           string
  code:         string
  name:         string
  description:  string | null
  type:         CheckInType
  interval:     number
  max_claims:   number
  rewards:      CheckInReward[]
  reset_policy: CheckInResetPolicy
  is_active:    boolean
  starts_at:    string | null
  ends_at:      string | null
  sort_order:   number
  status?:      CheckInStatus
}

export interface ClaimResultPayload {
  reward:  CheckInReward
  status:  CheckInStatus
  balance: { coin: number }
}

export interface PaginationQuery {
  page:      number
  page_size: number
}

// --- Player endpoints ---

export async function checkInGetPlans() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CheckInPlanPayload[]>>({
    url:         "/v1/check-in",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function checkInClaim(planId: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<ClaimResultPayload>>({
    url:         `/v1/check-in/${planId}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

// --- Admin endpoints ---

export async function checkInPlanFindAll(query: PaginationQuery) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CheckInPlanPayload[]>>({
    url:         "/v1/admin/check-in-plan",
    params:      query,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function checkInPlanFindOneById(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<CheckInPlanPayload>>({
    url:         `/v1/admin/check-in-plan/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
