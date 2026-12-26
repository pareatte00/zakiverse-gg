"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { Env } from "@/lib/const/const.env"
import { findCookie } from "@/lib/hook/cookie"
import { api, HttpResponse } from "./api"

export interface McpRequestPayload {
  id:           string
  client_name:  string
  redirect_uri: string
  expires_at:   string
  deny_url:     string
}

export interface McpConnectionPayload {
  id:           string
  client_name:  string
  created_at:   string
  approved_at:  string | null
  last_used_at: string | null
  expires_at:   string | null
}

export async function mcpFindRequest(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<McpRequestPayload>>({
    url:         `/v1/admin/mcp/requests/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function mcpApproveRequest(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.post<HttpResponse<{ redirect_url: string }>>({
    url:         `/v1/admin/mcp/requests/${id}/approve`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function mcpFindConnections() {
  const token = await findCookie(Cookie.accessToken)

  return await api.get<HttpResponse<McpConnectionPayload[]>>({
    url:         "/v1/admin/mcp/connections",
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}

export async function mcpDeleteConnection(id: string) {
  const token = await findCookie(Cookie.accessToken)

  return await api.delete<HttpResponse<void>>({
    url:         `/v1/admin/mcp/connections/${id}`,
    bearerToken: token,
    serviceKey:  Env.systemServiceKey,
  })
}
