"use client"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { GameButton } from "@/components/game/game-button"
import { useUser } from "@/components/provider/UserProvider"
import type { McpConnectionPayload, McpRequestPayload } from "@/lib/api/db/api.mcp"
import { mcpApproveRequest, mcpDeleteConnection, mcpFindConnections, mcpFindRequest } from "@/lib/api/db/api.mcp"
import { Admin } from "@/lib/const/const.url"
import { rememberLoginReturn, takeLoginReturn } from "@/lib/login-return"
import { checkSession } from "@/lib/session"
import { Bot, Unplug } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

function ConnectionRequest({ requestId }: { requestId: string }) {
  const { user } = useUser()
  const [ request, setRequest ] = useState<McpRequestPayload | null>(null)
  const [ error, setError ] = useState("")
  const [ submitting, setSubmitting ] = useState(false)

  useEffect(() => {
    async function load() {
      const { response, status } = await mcpFindRequest(requestId)

      if (status === 401) {
        rememberLoginReturn(`${Admin.ConnectMcp}?request=${requestId}`)
        checkSession(status)

        return
      }

      if (status >= 400 || !response?.payload) {
        setError(response?.error?.message ?? "Could not load this request.")

        return
      }

      takeLoginReturn()
      setRequest(response.payload)
    }

    void load()
  }, [ requestId ])

  async function handleApprove() {
    setSubmitting(true)

    const { response, status } = await mcpApproveRequest(requestId)

    if (status >= 400 || !response?.payload) {
      setSubmitting(false)
      setError(response?.error?.message ?? "Could not connect.")

      return
    }

    window.location.assign(response.payload.redirect_url)
  }

  if (error) {
    return (
      <div className={"mt-6 rounded-xl border border-red-900/50 bg-red-950/30 p-5 text-sm text-red-300"} role={"alert"}>
        {error}
      </div>
    )
  }

  if (!request) {
    return <div className={"mt-6 h-44 animate-pulse rounded-xl bg-zinc-800/40"} />
  }

  return (
    <section className={"mt-6 rounded-xl border border-amber-500/30 bg-zinc-900 p-6"}>
      <h2 className={"text-base font-semibold text-zinc-100"}>
        Connect {request.client_name || "an unnamed AI client"}?
      </h2>

      <p className={"mt-2 max-w-prose text-sm text-zinc-400"}>
        It will be able to read and change everything your admin account can. Only continue if you just started this from your own AI client.
      </p>

      <dl className={"mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm"}>
        <dt className={"text-zinc-500"}>Acts as</dt>
        <dd className={"text-zinc-200"}>{user?.username ?? "…"}</dd>
        <dt className={"text-zinc-500"}>Returns to</dt>
        <dd className={"break-all text-zinc-200"}>{request.redirect_uri}</dd>
      </dl>

      <div className={"mt-6 flex gap-3"}>
        <GameButton disabled={submitting} variant={"amber"} onClick={() => void handleApprove()}>
          {submitting ? "Connecting…" : "Connect"}
        </GameButton>

        <GameButton disabled={submitting} variant={"ghost"} onClick={() => window.location.assign(request.deny_url)}>
          Cancel
        </GameButton>
      </div>
    </section>
  )
}

function Connections() {
  const [ connections, setConnections ] = useState<McpConnectionPayload[] | null>(null)
  const [ error, setError ] = useState("")
  const load = useCallback(async () => {
    const { response, status } = await mcpFindConnections()

    if (status >= 400) {
      setError(response?.error?.message ?? "Could not load your connections.")

      return
    }

    setConnections(response?.payload ?? [])
  }, [])

  useEffect(() => {
    void load()
  }, [ load ])

  async function handleDisconnect(connection: McpConnectionPayload) {
    const { response, status } = await mcpDeleteConnection(connection.id)

    if (status >= 400) {
      toast.error(response?.error?.message ?? "Could not disconnect.")

      return
    }

    toast.success("Disconnected")
    void load()
  }

  return (
    <section className={"mt-10"}>
      <h2 className={"text-sm font-semibold text-zinc-300"}>Your connections</h2>

      {error && <p className={"mt-3 text-sm text-red-300"}>{error}</p>}

      {connections?.length === 0 && (
        <p className={"mt-3 text-sm text-zinc-500"}>
          No AI client is connected. Add this API&apos;s
          {" "}
          <code>/mcp</code>
          {" "}
          address as a connector in your AI client to start.
        </p>
      )}

      {!!connections?.length && (
        <ul className={"mt-3 divide-y divide-zinc-800 rounded-xl border border-zinc-800"}>
          {connections.map((connection) => (
            <li className={"flex items-center gap-4 p-4"} key={connection.id}>
              <Bot className={"h-5 w-5 shrink-0 text-amber-400"} />

              <div className={"min-w-0 flex-1"}>
                <p className={"truncate text-sm text-zinc-100"}>{connection.client_name || "Unnamed AI client"}</p>

                <p className={"text-xs text-zinc-500"}>
                  Connected {new Date(connection.created_at).toLocaleString()}
                  {connection.last_used_at && ` · last used ${new Date(connection.last_used_at).toLocaleString()}`}
                </p>
              </div>

              <GameButton variant={"ghost"} onClick={() => void handleDisconnect(connection)}>
                <Unplug className={"h-4 w-4"} />
                {" "}
                Disconnect
              </GameButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ConnectMcp() {
  const requestId = useSearchParams().get("request")

  return (
    <div className={"p-8"}>
      <AdminPageHeader
        description={"Let an AI client such as Claude manage cards, packs and pools as you"}
        title={"Connect AI"}
      />

      {requestId && <ConnectionRequest requestId={requestId} />}
      <Connections />
    </div>
  )
}

export default function ConnectMcpPage() {
  return (
    <Suspense>
      <ConnectMcp />
    </Suspense>
  )
}
