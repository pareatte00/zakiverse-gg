"use client"

import { FriendRow } from "@/components/game/friend-row"
import { GameIcon } from "@/components/game/game-icon"
import { GlassSearch } from "@/components/game/glass-search"
import { GlassTabs } from "@/components/game/glass-tabs"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { friendAdd, friendFindAll, type FriendPayload, friendRemove, friendSearch } from "@/lib/api/db/api.friend"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { Private } from "@/lib/const/const.url"
import { useRemote } from "@/lib/hook/use-remote"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

const REFRESH_MS = 60_000
const TYPING_MS = 250
const FAILED = "Something went wrong. Please try again."

/** The button in the header and its sheet with friends, requests and every other player by name. */
export function FriendsButton() {
  const router = useRouter()
  const { check, countTo, search: onSearch, seeOf } = useChallenges()
  const { data: players, reload } = useRemote("friends", friendFindAll)
  const [ found, setFound ] = useState<FriendPayload[] | null>(null)
  const [ search, setSearch ] = useState("")
  const [ isOpen, setIsOpen ] = useState(false)
  const [ asking, setAsking ] = useState(false)
  const [ busy, setBusy ] = useState<string | null>(null)
  const [ error, setError ] = useState<string | null>(null)
  const lastSearch = useRef(0)
  const text = search.trim()
  const asked = players?.filter((player) => player.status === "asked") ?? []
  const find = useCallback(async (name: string) => {
    const id = ++lastSearch.current
    const { response } = await friendSearch(name)

    // Only the newest answer counts, whichever comes back last.
    if (id !== lastSearch.current) return

    setFound(response?.payload ?? [])
    setError(response?.payload ? null : FAILED)
  }, [])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void reload()
    }
    const id = setInterval(refresh, REFRESH_MS)

    document.addEventListener("visibilitychange", refresh)

    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [ reload ])

  useEffect(() => {
    if (!text) {
      lastSearch.current++
      setFound(null)

      return
    }

    const id = setTimeout(() => void find(text), TYPING_MS)

    return () => clearTimeout(id)
  }, [ text, find ])

  async function change(call: typeof friendAdd, id: string) {
    setBusy(id)
    setError(null)

    const { response, status } = await call(id)

    if (status >= 400) setError(response?.error?.message ?? FAILED)

    await Promise.all([ reload(), text && find(text) ])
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
  const list = text ? found : players && (asking ? [ ...asked, ...sent ] : players.filter((player) => player.status === "friend"))

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(next) => {
        setIsOpen(next)
        if (!next) return

        countTo("boomerang", 10)
        setSearch("")
        setError(null)
        setAsking(asked.length > 0)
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
              tabs={[ { value: "friends", label: "Friends" }, { value: "requests", label: "Requests", count: asked.length, isAlert: true } ]}
              value={asking ? "requests" : "friends"}
              onChange={(value) => setAsking(value === "requests")}
            />
          </div>
        )}

        {error && <p className={"mt-3 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>{error}</p>}

        <ul className={"mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain [scrollbar-width:none]"}>
          {list?.length === 0 && !error && <li className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{text ? "No player with that name." : asking ? "No requests right now." : "No friends yet. Find some above."}</li>}

          {list?.map((player) => (
            <FriendRow busy={busy === player.id} key={player.id} player={player} onAdd={() => change(friendAdd, player.id)} onRemove={() => change(friendRemove, player.id)} onVisit={() => visit(player.id)} />
          ))}
        </ul>
      </DrawerContent>
    </Drawer>
  )
}
