"use client"

import { EchoPickOverlay } from "@/components/game/echo-pick-overlay"
import type { EchoListPayload, EchoPayload } from "@/lib/api/db/api.echo"
import { echoFindAll } from "@/lib/api/db/api.echo"
import { AnimatePresence } from "framer-motion"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react"

const REFRESH_MS = 60_000

interface EchoContextValue {
  /** null until it is loaded. */
  list:   EchoListPayload | null
  reload: () => Promise<void>
  /** Shows an echo full screen, where the player can pick from it. onClose runs as it starts to leave. */
  open:   (echo: EchoPayload, onClose?: () => void) => void
}

const EchoContext = createContext<EchoContextValue>({ list: null, reload: async () => {}, open: () => {} })

/** Echoes are shared by the bell in the header and the sheet on Home. */
export function EchoProvider({ children }: { children: ReactNode }) {
  const [ list, setList ] = useState<EchoListPayload | null>(null)
  const [ opened, setOpened ] = useState<{ echo: EchoPayload, onClose?: () => void } | null>(null)
  const reload = useCallback(async () => {
    const { response } = await echoFindAll()

    if (response?.payload) setList(response.payload)
  }, [])
  const open = useCallback((echo: EchoPayload, onClose?: () => void) => setOpened({ echo, onClose }), [])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void reload()
    }

    refresh()

    const id = setInterval(refresh, REFRESH_MS)

    document.addEventListener("visibilitychange", refresh)

    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [ reload ])

  return (
    <EchoContext value={{ list, reload, open }}>
      {children}

      <AnimatePresence>
        {opened && (
          <EchoPickOverlay
            echo={opened.echo}
            key={opened.echo.id}
            nextTicketAt={list?.next_ticket_at ?? null}
            tickets={list?.tickets ?? 0}
            onClose={() => {
              setOpened(null)
              opened.onClose?.()
            }}
            onPicked={reload}
          />
        )}
      </AnimatePresence>
    </EchoContext>
  )
}

export function useEchoes() {
  return useContext(EchoContext)
}
