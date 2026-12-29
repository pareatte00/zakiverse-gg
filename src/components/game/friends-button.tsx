"use client"

import { FriendRow } from "@/components/game/friend-row"
import { GameIcon } from "@/components/game/game-icon"
import { GlassSearch } from "@/components/game/glass-search"
import { GameLoader } from "@/components/game/game-loader"
import { GlassTabs } from "@/components/game/glass-tabs"
import { LoadMore } from "@/components/game/load-more"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { friendAdd, friendFindAll, type FriendPayload, friendRemove, friendSearch } from "@/lib/api/db/api.friend"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { Private } from "@/lib/const/const.url"
import { useRefresh } from "@/lib/hook/use-refresh"
import { useRemote } from "@/lib/hook/use-remote"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

const TYPING_MS = 250
const FAILED = "Something went wrong. Please try again."

type View = "friends" | "requests" | "all"

/** Players from the API, as many pages as were loaded. */
interface Found { players: FriendPayload[], page: number, pages: number, total: number }

/** The button in the header and its sheet with friends, requests and every other player by name. */
export function FriendsButton() {
  const router = useRouter()
  const { check, countTo, search: onSearch, seeOf } = useChallenges()
  const { data: players, reload } = useRemote("friends", friendFindAll)
  const [ found, setFound ] = useState<Found | null>(null)
  const [ search, setSearch ] = useState("")
  const [ isOpen, setIsOpen ] = useState(false)
  const [ view, setView ] = useState<View>("friends")
  const [ busy, setBusy ] = useState<string | null>(null)
  const [ error, setError ] = useState<string | null>(null)
  const lastSearch = useRef(0)
  const text = search.trim()
  const isListing = isOpen && (view === "all" || !!text)
  const asked = players?.filter((player) => player.status === "asked") ?? []
  const find = useCallback(async (name: string, page: number) => {
    const id = ++lastSearch.current
    const { response } = await friendSearch(name, page)

    // Only the newest answer counts, whichever comes back last.
    if (id !== lastSearch.current) return true

    const { payload, meta } = response ?? {}

    if (page > 1 && !payload) return false

    setError(payload ? null : FAILED)
    setFound((now) => {
      const before = page > 1 && now ? now.players : []
      const known = new Set(before.map((player) => player.id))

      return { players: [ ...before, ...(payload ?? []).filter((player) => !known.has(player.id)) ], page, pages: meta?.total_pages ?? 1, total: meta?.total_items ?? 0 }
    })

    return true
  }, [])

  useRefresh(reload)

  useEffect(() => {
    lastSearch.current++
    if (!text) setFound(null)
    if (!isListing) return

    const id = setTimeout(() => void find(text, 1), text ? TYPING_MS : 0)

    return () => clearTimeout(id)
  }, [ text, isListing, find ])

  async function change(call: typeof friendAdd, id: string) {
    setBusy(id)
    setError(null)

    const { response, status } = await call(id)

    if (status >= 400) setError(response?.error?.message ?? FAILED)

    await reload()
    setBusy(null)
    check()
  }

  function visit(id: string) {
    countTo("admirer", 5, id)
    seeOf("nosy", 5, id)
    setIsOpen(false)
    router.push(`${Private.Profile}/${id}`)
  }

  const sent = players?.filter((player) => player.status === "sent") ?? []
  // The friends list is the newest, so adding somebody shows without loading the pages again.
  const statuses = new Map(players?.map((player) => [ player.id, player.status ]))
  const everyone = found?.players.map((player) => players ? { ...player, status: statuses.get(player.id) ?? "none" } : player)
  const list = isListing ? everyone : players && (view === "requests" ? [ ...asked, ...sent ] : players.filter((player) => player.status === "friend"))
  const empty = text ? "No player with that name." : view === "all" ? "Nobody else is here yet." : view === "requests" ? "No requests right now." : "No friends yet. Look in All players."

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(next) => {
        setIsOpen(next)
        if (!next) return

        countTo("boomerang", 10)
        setSearch("")
        setError(null)
        setView(asked.length > 0 ? "requests" : "friends")
        void reload()
      }}
    >
      <DrawerTrigger asChild>
        <button aria-label={asked.length > 0 ? `Friends, ${asked.length} new ${asked.length === 1 ? "request" : "requests"}` : "Friends"} className={"relative flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"} type={"button"}>
          <GameIcon name={"friends"} size={27} />
          {asked.length > 0 && <span className={"absolute right-0 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.6875rem] font-bold tabular-nums text-white"}>{asked.length}</span>}
        </button>
      </DrawerTrigger>

      <DrawerContent className={"glass-panel mx-auto h-[80dvh] max-w-[480px] rounded-b-none border-b-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"}>
        <DrawerTitle className={"sr-only"}>Friends</DrawerTitle>
        <DrawerDescription className={"sr-only"}>Your friends, requests and other players</DrawerDescription>

        <div className={"mt-4 flex shrink-0"}>
          <GlassSearch
            placeholder={"Find players"}
            value={search}
            onChange={(name) => {
              setSearch(name)
              onSearch(name)
            }}
          />
        </div>

        {!text && (
          <div className={"mt-3"}>
            <GlassTabs
              tabs={[ { value: "friends", label: "Friends" }, { value: "requests", label: "Requests", count: asked.length, isAlert: true }, { value: "all", label: "All players" } ]}
              value={view}
              onChange={setView}
            />
          </div>
        )}

        {isListing && !text && !!found?.total && <p className={"mt-3 text-[0.8125rem]/4.5 text-stone-300"}>{`${found.total + 1} players in the game, with you`}</p>}
        {error && <p className={"mt-3 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>{error}</p>}

        <ul className={"mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain [scrollbar-width:none]"}>
          {list?.length === 0 && !error && <li className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{empty}</li>}

          {list?.map((player) => (
            <FriendRow busy={busy === player.id} key={player.id} player={player} onAdd={() => change(friendAdd, player.id)} onRemove={() => change(friendRemove, player.id)} onVisit={() => visit(player.id)} />
          ))}

          {isListing && !found && !error && (
            <li className={"flex justify-center py-16"}>
              <GameLoader />
            </li>
          )}

          {isListing && found && found.page < found.pages && (
            <li>
              <LoadMore key={text} page={found.page} onLoad={() => find(text, found.page + 1)} />
            </li>
          )}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
