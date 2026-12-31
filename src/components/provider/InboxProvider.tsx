"use client"

import { GameLoader } from "@/components/game/game-loader"
import { InboxSheet, type InboxTab } from "@/components/game/inbox/inbox-sheet"
import { PackIntro } from "@/components/game/inbox/pack-intro"
import { PullBanner } from "@/components/game/inbox/pull-banner"
import { useBanner } from "@/components/provider/BannerProvider"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useEchoes } from "@/components/provider/EchoProvider"
import { useUser } from "@/components/provider/UserProvider"
import { echoFindBigPulls, type EchoPayload } from "@/lib/api/db/api.echo"
import { inboxClaim, inboxFindAll, type InboxMessagePayload, inboxRead } from "@/lib/api/db/api.inbox"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { Private } from "@/lib/const/const.url"
import { useMayInterrupt } from "@/lib/hook/use-quiet"
import { meetSeries, newSeriesOf, showSeries } from "@/lib/series-met"
import { useRefresh } from "@/lib/hook/use-refresh"
import { echoHit } from "@/lib/echo"
import { canClaim, isGift, newPacksOf } from "@/lib/inbox"
import { keepPushAlive } from "@/lib/push"
import { AnimatePresence, motion } from "framer-motion"
import { usePathname, useRouter } from "next/navigation"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

/** Until here the big pulls were looked at. */
const SEEN_KEY = "pulls-seen-at"
/** Until here Eternals had their banner. */
const TOLD_KEY = "pulls-told-at"
const MAX_BANNERS = 2
/** With a slow answer the player gets to see Home anyway. */
const CURTAIN_MS = 8000
/** How soon the intro of new packs looks again whether the sheet in its way has closed. */
const SHEET_MS = 300
const TABS: InboxTab[] = [ "mail", "pulls" ]

interface InboxContextValue {
  /** Everything new or waiting. */
  unread:     number
  show:       (tab: InboxTab) => void
  /** Asks for everything again. New packs start their intro before it is done. Null when there was no answer. */
  reload:     () => Promise<InboxMessagePayload[] | null>
  /** New packs came and their intro is still to start, so nothing may show them yet. */
  isIntroDue: boolean
  /** The packs of the intro that covers the screen now. */
  introPacks: PackPayload[] | null
}

const InboxContext = createContext<InboxContextValue>({ unread: 0, show: () => {}, reload: async () => null, isIntroDue: false, introPacks: null })

/** Messages, gifts, new packs and the big pulls of others, with the sheet they are in. */
export function InboxProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const showBanner = useBanner()
  const { unlock } = useChallenges()
  const { user, loading: isUserLoading, setCoin } = useUser()
  const mayInterrupt = useMayInterrupt()
  const { list: echoes, reload: reloadEchoes, open: openEcho } = useEchoes()
  const [ messages, setMessages ] = useState<InboxMessagePayload[] | null>(null)
  const [ pulls, setPulls ] = useState<EchoPayload[] | null>(null)
  // Nothing is new until the browser has said what was seen before.
  const [ seenAt, setSeenAt ] = useState<string | null>(null)
  const [ isOpen, setIsOpen ] = useState(false)
  const [ tab, setTab ] = useState<InboxTab>("mail")
  const [ claiming, setClaiming ] = useState<string | null>(null)
  const [ failed, setFailed ] = useState(false)
  /** isAuto: it came by itself, not from the inbox. */
  const [ intro, setIntro ] = useState<{ packs: PackPayload[], isAuto: boolean } | null>(null)
  const [ isChecked, setIsChecked ] = useState(false)
  /** Home stays black after a start until it is known that no intro comes first. Also on the server, or it would show for a moment. */
  const [ isCurtain, setIsCurtain ] = useState(true)
  const newest = pulls?.[0]?.created_at
  const packs = useMemo(() => newPacksOf(messages ?? []), [ messages ])
  const unread = (messages?.filter((message) => (message.packs.length === 0 && (!message.is_read || canClaim(message)))).length ?? 0)
    + (packs.isRead ? 0 : 1)
    + (seenAt === null ? 0 : pulls?.filter((pull) => pull.created_at > seenAt).length ?? 0)
  /** One answer is enough for everybody who asks at the same time. */
  const asking = useRef<Promise<InboxMessagePayload[] | null> | null>(null)
  const reload = useCallback(() => {
    asking.current ??= (async () => {
      // Requests leave one after the other, and Home waits for this one.
      const inbox = inboxFindAll().catch(() => null)

      void echoFindBigPulls().then(({ response }) => response?.payload && setPulls(response.payload)).catch(() => null)

      const answer = await inbox

      if (answer?.response?.payload) setMessages(answer.response.payload)

      setIsChecked(true)
      asking.current = null

      return answer?.response?.payload ?? null
    })()

    return asking.current
  }, [])
  const markPulls = useCallback(() => {
    if (!newest) return

    localStorage.setItem(SEEN_KEY, newest)
    setSeenAt(newest)
  }, [ newest ])
  const show = useCallback((next: InboxTab) => {
    setTab(next)
    setIsOpen(true)
    if (next === "pulls") markPulls()
  }, [ markPulls ])

  useEffect(() => {
    setSeenAt(localStorage.getItem(SEEN_KEY) ?? "")
    void keepPushAlive().catch(() => null)

    if (document.visibilityState === "visible") void reload()
  }, [ reload ])

  useRefresh(reload)

  const isHome = pathname === Private.Home
  const isNamed = !!user?.is_name_chosen
  const [ looks, setLooks ] = useState(0)

  // New packs show themselves once, the first time a player is on Home after they came.
  // Before the screen is painted, so the packs are never seen first.
  useLayoutEffect(() => {
    if (packs.isRead || intro || isOpen || !isHome || !isNamed || !mayInterrupt) return

    // It starts once the sheet that is open has closed
    if (document.querySelector("[role=dialog]")) {
      const id = setTimeout(() => setLooks((count) => count + 1), SHEET_MS)

      return () => clearTimeout(id)
    }

    setIntro({ packs: packs.packs, isAuto: true })
  }, [ packs, intro, isOpen, isHome, isNamed, mayInterrupt, looks ])

  // The curtain stays for a new player who still has to choose a name, when an intro comes after it.
  useLayoutEffect(() => {
    if (isCurtain && (!isHome || isOpen || intro || (isChecked && !isUserLoading && (packs.isRead || !user)))) setIsCurtain(false)
  }, [ isCurtain, isHome, isOpen, intro, isChecked, isUserLoading, packs, user ])

  useEffect(() => {
    if (!isCurtain || (user && !isNamed)) return

    const id = setInterval(() => {
      if (document.visibilityState === "visible") setIsCurtain(false)
    }, CURTAIN_MS)

    return () => clearInterval(id)
  }, [ isCurtain, isNamed, user ])

  function change(next: boolean) {
    setIsOpen(next)
    setFailed(false)
    if (next || !messages) return

    // News has nothing to tap, so closing the inbox is what marks it as read. New packs still have their intro.
    const ids = messages.filter((message) => !message.is_read && !isGift(message) && message.packs.length === 0).map((message) => message.id)

    if (ids.length > 0) read(ids)
  }

  function read(ids: string[]) {
    setMessages((list) => list?.map((message) => ids.includes(message.id) ? { ...message, is_read: true } : message) ?? null)
    void inboxRead(ids).catch(() => null)
  }

  async function claim(ids: string[], button: string) {
    if (claiming) return

    setClaiming(button)
    setFailed(false)

    const answer = await inboxClaim(ids).catch(() => null)
    const payload = answer?.response?.payload

    if (payload) {
      setMessages((list) => list?.map((message) => ids.includes(message.id) ? { ...message, is_read: true, is_claimed: true } : message) ?? null)
      setCoin(payload.coin)
      void reloadEchoes()
    }
    else {
      setFailed(true)
      // Claimed on another device, perhaps: show where the player really stands.
      await reload()
    }

    setClaiming(null)
  }

  /** The sheet steps aside for the Echo Pick and is there again afterwards. */
  const openPull = useCallback((pull: EchoPayload) => {
    setIsOpen(false)
    openEcho(pull, () => {
      show("pulls")
      void reload()
    })
  }, [ openEcho, reload, show ])
  // Somebody got an Eternal: a banner for each that was not told about yet.
  const openPullRef = useRef(openPull)

  useEffect(() => {
    openPullRef.current = openPull
  })

  useEffect(() => {
    if (!newest || !pulls) return

    const toldAt = localStorage.getItem(TOLD_KEY)

    localStorage.setItem(TOLD_KEY, newest)
    if (toldAt === null) return

    pulls.filter((pull) => pull.created_at > toldAt && echoHit(pull).rarity === "prismatic" && Date.parse(pull.expires_at) > Date.now())
      .slice(0, MAX_BANNERS)
      .reverse()
      .forEach((pull) => showBanner({
        id:     pull.id,
        render: (done) => <PullBanner pull={pull} onDone={done} onOpen={() => openPullRef.current(pull)} />,
      }))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pulls changes with every refresh, newest only with a new one
  }, [ newest, showBanner ])

  // A tap on a notification of the phone: ?inbox=pulls opens that list.
  const showRef = useRef(show)

  useEffect(() => {
    showRef.current = show
  })

  useEffect(() => {
    const follow = (address: string) => {
      const url = new URL(address, location.origin)
      const wanted = TABS.find((item) => item === url.searchParams.get("inbox"))

      if (wanted) showRef.current(wanted)

      return !!wanted
    }

    if (follow(location.href)) history.replaceState(null, "", location.pathname)

    const onMessage = (event: MessageEvent<{ url?: string }>) => {
      if (event.data?.url && !follow(event.data.url)) router.push(event.data.url)
    }

    navigator.serviceWorker?.addEventListener("message", onMessage)

    return () => navigator.serviceWorker?.removeEventListener("message", onMessage)
  }, [ router ])

  function closeIntro() {
    const ids = messages?.filter((message) => !message.is_read && message.packs.length > 0).map((message) => message.id) ?? []

    if (ids.length > 0) read(ids)

    if (intro) meetSeries(newSeriesOf(intro.packs))

    setIntro(null)
  }

  /** Watching the intro to its end leads to the packs, skipping it back to where it came from. */
  function endIntro() {
    const dropped = intro?.isAuto ? newSeriesOf(intro.packs).at(-1) : null

    closeIntro()
    if (dropped) showSeries(dropped)
    if (!isHome) router.push(Private.Home)
    else document.querySelector("section[aria-label=Packs]")?.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  const isIntroDue = !packs.isRead && !intro
  const introPacks = intro?.packs ?? null
  const value = useMemo(() => ({ unread, show, reload, isIntroDue, introPacks }), [ unread, show, reload, isIntroDue, introPacks ])

  return (
    <InboxContext value={value}>
      {children}

      <InboxSheet
        claiming={claiming}
        failed={failed}
        isSecret={!packs.isRead}
        messages={messages}
        open={isOpen}
        packs={packs.packs}
        pickedIds={echoes?.echoes.filter((echo) => echo.is_picked).map((echo) => echo.id) ?? []}
        pulls={pulls}
        tab={tab}
        onClaim={claim}
        onOpenChange={change}
        onOpenPacks={() => {
          change(false)
          setIntro({ packs: packs.packs, isAuto: false })
        }}
        onOpenPull={openPull}
        onRead={(id) => read([ id ])}
        onTabChange={show}
      />

      <AnimatePresence>
        {isCurtain && isHome && !intro && (
          <motion.div className={"fixed inset-0 z-[80] flex items-center justify-center bg-stone-950"} exit={{ opacity: 0 }} initial={false} key={"curtain"} transition={{ duration: 0.25 }}>
            <GameLoader className={"animate-in fade-in-0 fill-mode-both delay-300 duration-300"} size={48} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {intro && (
          <PackIntro
            isInstant={intro.isAuto}
            packs={intro.packs}
            onClose={endIntro}
            onSkip={(isEarly) => {
              if (isEarly) unlock("impatient")

              closeIntro()
              if (!intro.isAuto) show("mail")
            }}
          />
        )}
      </AnimatePresence>
    </InboxContext>
  )
}

export const useInbox = () => useContext(InboxContext)
