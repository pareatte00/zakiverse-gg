"use client"

import { AdminFields, AdminSection, formatDateTime } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { useUser } from "@/components/provider/UserProvider"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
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
      <Alert className={"mt-6"} variant={"destructive"}>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (!request) return <Skeleton className={"mt-6 h-44"} />

  return (
    <Card className={"mt-6 border-primary/30"}>
      <CardHeader>
        <CardTitle className={"text-base"}>Connect {request.client_name || "an unnamed AI client"}?</CardTitle>

        <CardDescription className={"max-w-prose"}>
          It will be able to read and change everything your admin account can. Only continue if you just started this from your own AI client.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <AdminFields fields={[ [ "Acts as", user?.username ?? "…" ], [ "Returns to", request.redirect_uri ] ]} />
      </CardContent>

      <CardFooter className={"gap-3"}>
        <Button disabled={submitting} onClick={() => void handleApprove()}>
          {submitting ? "Connecting…" : "Connect"}
        </Button>

        <Button disabled={submitting} variant={"outline"} onClick={() => window.location.assign(request.deny_url)}>
          Cancel
        </Button>
      </CardFooter>
    </Card>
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
    <AdminSection title={"Your connections"}>
      {error && (
        <Alert variant={"destructive"}>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {connections?.length === 0 && (
        <p className={"text-sm text-muted-foreground"}>
          No AI client is connected. Add this API&apos;s
          {" "}
          <code>/mcp</code>
          {" "}
          address as a connector in your AI client to start.
        </p>
      )}

      {!!connections?.length && (
        <Card>
          <ItemGroup className={"divide-y"}>
            {connections.map((connection) => (
              <div key={connection.id} role={"listitem"}>
                <Item>
                  <ItemMedia className={"text-primary"} variant={"icon"}>
                    <Bot />
                  </ItemMedia>

                  <ItemContent className={"min-w-0"}>
                    <ItemTitle>{connection.client_name || "Unnamed AI client"}</ItemTitle>

                    <ItemDescription className={"text-xs"}>
                      Connected {formatDateTime(connection.created_at)}
                      {connection.last_used_at && `, last used ${formatDateTime(connection.last_used_at)}`}
                    </ItemDescription>
                  </ItemContent>

                  <ItemActions>
                    <Button size={"sm"} variant={"outline"} onClick={() => void handleDisconnect(connection)}>
                      <Unplug />
                      Disconnect
                    </Button>
                  </ItemActions>
                </Item>
              </div>
            ))}
          </ItemGroup>
        </Card>
      )}
    </AdminSection>
  )
}

function ConnectMcp() {
  const requestId = useSearchParams().get("request")

  return (
    <div className={"p-4 sm:p-8"}>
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
