"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { CollectionSortMenu } from "@/components/game/collection-sort"
import { GameLoader } from "@/components/game/game-loader"
import { GlassSearch } from "@/components/game/glass-search"
import { RewardAmount } from "@/components/game/profile/amounts"
import { ChallengeRow } from "@/components/game/profile/challenge-list"
import { PageShell } from "@/components/game/profile/page-shell"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useEchoes } from "@/components/provider/EchoProvider"
import { useUser } from "@/components/provider/UserProvider"
import { challengeClaim, challengeFindAll, type ChallengePayload } from "@/lib/api/db/api.challenge"
import { profileFindChallenges, type ProfilePayload, type UpdateProfileRequest } from "@/lib/api/db/api.profile"
import { Private } from "@/lib/const/const.url"
import { isCombine, isFrame, isStep, putOn } from "@/lib/challenge"
import { useSetAnime } from "@/lib/hook/use-set-anime"
import { getRemote, setRemote, useRemote } from "@/lib/hook/use-remote"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

const VIEWS = [ "Closest", "All", "Done" ] as const
const CLOSEST = 12
const FOUND_MS = 1800
const GREEDY = 10

export const CHALLENGES = "challenges:me"

interface ChallengesPageProps {
  profile:  ProfilePayload
  /** Without it the page only shows how far they are. */
  isMine:   boolean
  /** The challenge to go to, for somebody who tapped something locked. */
  goTo:     string | null
  onBack:   () => void
  onChange: (change: UpdateProfileRequest) => void
}

/** Every challenge of a player with how to do it. On their own, a tap on one that is done puts on all it gives. */
export function ChallengesPage({ profile, isMine, goTo, onBack, onChange }: ChallengesPageProps) {
  const router = useRouter()
  const { setCoin } = useUser()
  const { reload: reloadEchoes } = useEchoes()
  const { revision, setClaimable, search: onSearch, unlock } = useChallenges()
  const { data, failed, reload } = useRemote(isMine ? CHALLENGES : `challenges:${profile.id}`, () => isMine ? challengeFindAll() : profileFindChallenges(profile.id))
  const [ view, setView ] = useState<typeof VIEWS[number]>(goTo ? "All" : isMine ? "Closest" : "Done")
  const [ search, setSearch ] = useState("")
  const [ anime, setAnime ] = useState<string | null>(null)
  const animeOf = useSetAnime()
  const [ found, setFound ] = useState(goTo)
  /** A code, or all of them. */
  const [ claiming, setClaiming ] = useState<string | null>(null)
  const [ error, setError ] = useState(false)
  const wentTo = useRef(false)
  const list = data ?? []
  const toClaim = list.filter((item) => isMine && item.is_earned && !item.is_claimed)
  const closest = list.filter((item) => !item.is_earned && item.progress > 0).sort((a, b) => b.progress / b.goal - a.progress / a.goal).slice(0, CLOSEST)
  const isLoaded = data !== undefined

  useEffect(() => {
    if (revision) void reload()
  }, [ reload, revision ])

  useEffect(() => {
    if (!goTo || !isLoaded || wentTo.current) return

    wentTo.current = true
    document.getElementById(`challenge-${goTo}`)?.scrollIntoView({ block: "center" })
  }, [ goTo, isLoaded ])

  useEffect(() => {
    if (!isLoaded) return

    const id = setTimeout(() => setFound(null), FOUND_MS)

    return () => clearTimeout(id)
  }, [ isLoaded ])

  async function claim(items: ChallengePayload[], button: string) {
    if (claiming) return

    setClaiming(button)
    setError(false)

    const answer = await challengeClaim(items.map((item) => item.code)).catch(() => null)
    const payload = answer?.response?.payload

    if (payload) {
      const taken = new Set(payload.codes)
      const next = (getRemote<ChallengePayload[]>(CHALLENGES) ?? []).map((item) => taken.has(item.code) ? { ...item, is_claimed: true } : item)

      setRemote(CHALLENGES, next)
      setClaimable(next.filter((item) => item.is_earned && !item.is_claimed).length)
      setCoin(payload.coin)
      void reloadEchoes()
      if (items.length >= GREEDY) unlock("greedy")
    }
    else {
      setError(true)
      await reload()
    }

    setClaiming(null)
  }

  const has = (text: string) => text.toLowerCase().includes(search.trim().toLowerCase())
  const row = (item: ChallengePayload) => (
    <ChallengeRow
      challenge={item}
      claiming={claiming === item.code}
      isFound={found === item.code}
      isWorn={item.code === (isFrame(item) ? profile.frame : profile.title?.code)}
      key={item.code}
      player={profile}
      onClaim={isMine ? () => claim([ item ], item.code) : undefined}
      onSolve={isMine && isCombine(item) ? () => router.push(`${Private.Collection}?view=combine&set=${encodeURIComponent(item.code)}&from=profile`) : undefined}
      onWear={isMine && !isStep(item) ? () => onChange(putOn(item)) : undefined}
    />
  )
  const animes = [ ...new Set(list.flatMap((item) => animeOf.get(item.code) ?? [])) ].sort()
  const ofAnime = anime ? list.filter((item) => animeOf.get(item.code) === anime) : list
  const shown = ofAnime.filter((item) => (view !== "Done" || item.is_earned) && (has(item.label) || has(item.how)))
  /** Done starts with these, before the groups. */
  const waiting = view === "Done" ? shown.filter((item) => toClaim.includes(item)) : []
  const grouped = shown.filter((item) => !waiting.includes(item))
  const groups = [ ...new Set(grouped.map((item) => item.group)) ]
  const isEmpty = isLoaded && (view === "Closest" ? closest : shown).length === 0

  return (
    <PageShell
      title={isMine ? "Challenges" : `${profile.username}'s challenges`}
      trailing={isLoaded && (
        <span className={"pr-2 text-[1.0625rem]/5.5 font-semibold tabular-nums text-stone-50"}>
          {list.filter((item) => item.is_earned).length}
          <span className={"text-stone-400"}>{` / ${list.length}`}</span>
        </span>
      )}
      onBack={onBack}
    >
      <div className={"px-4 py-3"}>
        <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 mb-4 space-y-2"}>
          <div className={"glass-island flex p-1"}>
            {VIEWS.filter((name) => isMine || name !== "Closest").map((name) => (
              <button
                aria-pressed={view === name}
                className={cn("h-11 flex-1 rounded-full border border-transparent text-[0.9375rem]/5 font-semibold text-stone-300", view === name && "glass-island-thumb text-stone-50")}
                key={name}
                type={"button"}
                onClick={() => {
                  setView(name)
                  scrollTo(0, 0)
                }}
              >
                {name}
              </button>
            ))}
          </div>

          {view !== "Closest" && (
            <div className={"flex items-center gap-2"}>
              <GlassSearch
                placeholder={"Challenges"}
                value={search}
                onChange={(text) => {
                  setSearch(text)
                  onSearch(text)
                  scrollTo(0, 0)
                }}
              />

              <CollectionSortMenu
                anime={{
                  options:  animes,
                  value:    anime,
                  onChange: (title) => {
                    setAnime(title)
                    scrollTo(0, 0)
                  },
                }}
              />
            </div>
          )}
        </div>

        <AnimatePresence initial={false}>
          {toClaim.length > 0 && (
            <motion.div animate={{ height: "auto", opacity: 1 }} className={"overflow-hidden"} exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
              <div className={"mb-4 flex items-center justify-between gap-3 rounded-3xl border border-amber-300/40 bg-white/6 p-4"}>
                <div>
                  <p className={"text-[0.8125rem]/4.5 text-stone-300"}>{`${toClaim.length} ${toClaim.length === 1 ? "reward" : "rewards"}`}</p>
                  <RewardAmount className={"mt-1 text-[1.0625rem]/5.5 text-stone-50"} coin={toClaim.reduce((sum, item) => sum + item.coin, 0)} tickets={toClaim.reduce((sum, item) => sum + item.echo_ticket, 0)} />
                </div>

                <ClaimButton claiming={claiming === "all"} className={"h-11 px-5"} onClick={() => claim(toClaim, "all")}>Claim all</ClaimButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && <p className={"mb-4 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>Could not claim. Please try again.</p>}
        {!isLoaded && (failed ? <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>Could not load the challenges.</p> : <GameLoader className={"mx-auto my-16"} />)}
        {isEmpty && <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{view === "Closest" ? "Open some packs to get closer to one." : search || anime ? "Nothing found." : "Nothing done yet."}</p>}

        {view === "Closest"
          ? <ul className={"space-y-2"}>{closest.map(row)}</ul>
          : (
            <div className={"space-y-6"}>
              {waiting.length > 0 && (
                <section>
                  <h3 className={"mb-2.5 flex items-baseline justify-between text-[1.0625rem]/5.5 font-semibold text-stone-50"}>
                    To claim
                    <span className={"text-[0.8125rem]/4.5 font-medium tabular-nums text-stone-400"}>{waiting.length}</span>
                  </h3>

                  <ul className={"space-y-2"}>{waiting.map(row)}</ul>
                </section>
              )}

              {groups.map((group) => {
                const all = ofAnime.filter((item) => item.group === group)

                return (
                  <section key={group}>
                    <h3 className={"mb-2.5 flex items-baseline justify-between text-[1.0625rem]/5.5 font-semibold text-stone-50"}>
                      {group}
                      <span className={"text-[0.8125rem]/4.5 font-medium tabular-nums text-stone-400"}>{`${all.filter((item) => item.is_earned).length} of ${all.length}`}</span>
                    </h3>

                    <ul className={"space-y-2"}>{grouped.filter((item) => item.group === group).map(row)}</ul>
                  </section>
                )
              })}
            </div>
          )}

        {isMine && view === "All" && !goTo && !search && !anime && shown.length > 0 && <motion.div className={"h-px"} onViewportEnter={() => unlock("bottom")} />}
      </div>
    </PageShell>
  )
}
