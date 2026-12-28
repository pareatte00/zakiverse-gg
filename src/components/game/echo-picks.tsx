"use client"

import { GameIcon } from "@/components/game/game-icon"
import { EchoCard } from "@/components/game/echo-card"
import { EchoTickets } from "@/components/game/echo-tickets"
import { FloatButton } from "@/components/game/float-button"
import { GlassTabs } from "@/components/game/glass-tabs"
import { PackCard } from "@/components/game/pack-card"
import { useEchoes } from "@/components/provider/EchoProvider"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import type { EchoPayload } from "@/lib/api/db/api.echo"
import { ECHO_PER_ROW, echoCards } from "@/lib/echo"
import { timeLeft } from "@/lib/time-left"
import { cn } from "@/lib/utils"
import { useRef, useState } from "react"

const LAST_HOUR_MS = 3_600_000
/** Where the first card goes, so the upper row sits in the middle. Each card takes two columns. */
const FIRST = [ "", "col-start-3", "col-start-2" ]

/** The pack on the left, and beside it the cards that came out of it. */
function EchoGrid({ echo }: { echo: EchoPayload }) {
  const cards = echoCards(echo)

  return (
    <span className={"pointer-events-none mx-auto mt-4 flex max-w-sm items-center gap-4"}>
      {/* PackCard keeps room under it for its shadow, which would push it off the middle. */}
      <span className={"block w-[31%] shrink-0"}>
        <span className={"mb-[calc(-12px-6%)] block"}>
          <PackCard pack={echo.pack} tiltEnabled={false} />
        </span>
      </span>

      <span className={"grid min-w-0 flex-1 grid-cols-6 gap-2"}>
        {cards.map((card, i) => (
          <span className={cn("col-span-2 block", i === 0 && FIRST[cards.length % ECHO_PER_ROW])} key={`${i}-${card.card_id}`}>
            <EchoCard card={card} />
          </span>
        ))}
      </span>
    </span>
  )
}

/** The button on Home and the sheet with the daily packs and packs of other players to pick from. */
export function EchoPicks() {
  const { list, open } = useEchoes()
  const [ isOpen, setIsOpen ] = useState(false)
  const [ tab, setTab ] = useState<"daily" | "players">("daily")
  const pickedRef = useRef(false)

  if (!list) return null

  const now = Date.now()
  const echoes = list.echoes.filter((echo) => !echo.is_picked && new Date(echo.expires_at).getTime() > now)
  const daily = echoes.filter((echo) => echo.is_daily)
  const others = echoes.filter((echo) => !echo.is_daily)
  const shown = tab === "daily" ? daily : others

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(next) => {
        pickedRef.current = false
        setIsOpen(next)
        // Coming back from a pick keeps the list, a new visit starts where there is something.
        if (next) setTab(daily.length > 0 || others.length === 0 ? "daily" : "players")
      }}
    >
      <DrawerTrigger asChild>
        <FloatButton
          badge={list.tickets > 0 ? { icon: "/nav/ticket.svg", text: `${list.tickets}` } : undefined}
          isReady={false}
          label={`Echo Pick, ${list.tickets} ${list.tickets === 1 ? "ticket" : "tickets"}, ${echoes.length} ${echoes.length === 1 ? "pack" : "packs"}`}
        >
          <GameIcon className={"drop-shadow-[0_3px_6px_rgb(0_0_0/0.55)]"} name={"echo"} size={54} />
        </FloatButton>
      </DrawerTrigger>

      <DrawerContent
        className={"glass-panel mx-auto h-[80dvh] data-[vaul-drawer-direction=bottom]:max-h-[80dvh] max-w-[480px] rounded-b-none border-b-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"}
        // The pull that opens takes the focus instead of the button on Home.
        onCloseAutoFocus={(e) => pickedRef.current && e.preventDefault()}
      >
        <div className={"flex items-center justify-between gap-3 px-1 pb-3 pt-4"}>
          <div className={"min-w-0"}>
            <DrawerTitle className={"text-lg font-semibold text-stone-50"}>Echo Pick</DrawerTitle>

            <DrawerDescription className={"text-[0.8125rem]/4.5 font-medium tabular-nums text-stone-300"}>
              {list.next_ticket_at ? `Next free ticket in ${timeLeft(list.next_ticket_at)}` : "Use a ticket to get more free ones"}
            </DrawerDescription>
          </div>

          <EchoTickets className={"text-base"} count={list.tickets} max={list.max_free_tickets} />
        </div>

        <GlassTabs
          tabs={[ { value: "daily", label: "Daily", count: daily.length }, { value: "players", label: "Players", count: others.length } ]}
          value={tab}
          onChange={setTab}
        />

        {shown.length === 0 && (
          <p className={"px-1 py-16 text-center text-[0.9375rem]/5 text-stone-300"}>
            {tab === "daily" ? "You picked from every daily pack. Five new ones come at 8 PM." : "Packs other players open show up here for 24 hours."}
          </p>
        )}

        <ul className={"mt-3 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain rounded-t-2xl [scrollbar-width:none]"}>
          {shown.map((echo) => (
            <li className={"shrink-0 [contain-intrinsic-size:auto_20rem] [content-visibility:auto]"} key={echo.id}>
              <button
                className={"w-full rounded-2xl bg-white/5 px-4 pb-5 pt-4 text-left transition-[scale] duration-200 active:scale-[0.98]"}
                type={"button"}
                onClick={() => {
                  pickedRef.current = true
                  setIsOpen(false)
                  open(echo, () => setIsOpen(true))
                }}
              >
                <span className={"flex items-center gap-3"}>
                  <span className={"min-w-0 flex-1 text-[0.8125rem]/4.5 text-stone-400"}>
                    <span className={"line-clamp-2 text-[0.9375rem]/5 font-semibold text-stone-100"}>{echo.username ?? echo.pack.name}</span>
                    {echo.username && echo.pack.name}
                  </span>

                  <span className={cn("flex shrink-0 items-center gap-1 text-[0.8125rem]/4.5 font-medium tabular-nums", new Date(echo.expires_at).getTime() - now < LAST_HOUR_MS ? "text-red-300" : "text-stone-300")}>
                    <GameIcon name={"clock"} size={17} />
                    {timeLeft(echo.expires_at)}
                  </span>
                </span>

                <EchoGrid echo={echo} />
              </button>
            </li>
          ))}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
