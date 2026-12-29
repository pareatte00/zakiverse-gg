"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { GameLoader } from "@/components/game/game-loader"
import { CHALLENGES, ChallengesPage } from "@/components/game/profile/challenges-page"
import { CollectionPage } from "@/components/game/profile/collection-page"
import { EditPage, type EditTab } from "@/components/game/profile/edit-page"
import { ProfileSettings } from "@/components/game/profile/profile-settings"
import { ProfileStats } from "@/components/game/profile/profile-stats"
import { ProfileView } from "@/components/game/profile/profile-view"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useUser } from "@/components/provider/UserProvider"
import { challengeFindAll } from "@/lib/api/db/api.challenge"
import { friendAdd, friendFindAll, friendRemove } from "@/lib/api/db/api.friend"
import { type FriendStatus, profileFindChallenges, profileFindCollection, profileFindOne, profileGetMe, type ProfilePayload, type UpdateProfileRequest } from "@/lib/api/db/api.profile"
import { RARITIES } from "@/lib/const/const.rarity"
import { Private } from "@/lib/const/const.url"
import { getRemote, useRemote } from "@/lib/hook/use-remote"
import { useViews } from "@/lib/hook/use-views"
import { ME, updateMe } from "@/lib/me"
import { looksOf } from "@/lib/silly"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

const STATUE_MS = 60_000
const PILL = "h-11 px-6 text-[0.9375rem]/5 font-semibold transition-[scale] active:scale-95"
const TABS: EditTab[] = [ "cards", "picture", "cover", "frame", "title", "bio" ]

function FriendButton({ status, busy, onAdd, onRemove }: { status: FriendStatus, busy: boolean, onAdd: () => void, onRemove: () => void }) {
  // Leaving a friend takes a second tap.
  const [ sure, setSure ] = useState(false)

  if (status === "none") return <ClaimButton claiming={busy} className={"h-11 px-7"} onClick={onAdd}>Add friend</ClaimButton>

  if (status === "asked") {
    return (
      <div className={"flex gap-2"}>
        <button className={cn("glass-island text-stone-200", PILL)} disabled={busy} type={"button"} onClick={onRemove}>Decline</button>
        <ClaimButton claiming={busy} className={"h-11 px-7"} onClick={onAdd}>Accept</ClaimButton>
      </div>
    )
  }

  return (
    <button
      className={cn("glass-island", PILL, sure ? "text-red-300" : "text-stone-50")}
      disabled={busy}
      type={"button"}
      onBlur={() => setSure(false)}
      onClick={() => {
        setSure(status === "friend" && !sure)
        if (status === "sent" || sure) onRemove()
      }}
    >
      {status === "sent" ? "Request sent" : sure ? "Remove friend?" : "Friends"}
    </button>
  )
}

/** Everything to choose from, for the edit page. Only loaded once that is open. */
function EditScreen({ profile, isMine, isHidden, startTab, onBack, onChallenge, onSolve }: { profile: ProfilePayload, isMine: boolean, isHidden: boolean, startTab: EditTab, onBack: () => void, onChallenge: (code: string) => void, onSolve: (code: string, tab: EditTab) => void }) {
  const { countTo, revision, search, seeOf, unlock } = useChallenges()
  const collection = useRemote(`collection:${profile.id}`, () => profileFindCollection(profile.id))
  const challenges = useRemote(isMine ? CHALLENGES : `challenges:${profile.id}`, () => isMine ? challengeFindAll() : profileFindChallenges(profile.id))
  const friends = useRemote("friends", friendFindAll)
  const { reload } = challenges

  useEffect(() => {
    if (revision) void reload()
  }, [ reload, revision ])

  async function change(next: UpdateProfileRequest, look?: Partial<ProfilePayload>) {
    if (next.picture) countTo("indecisive", 10)
    if (next.cover) countTo("redecorate", 10)
    if (next.title) countTo("identity", 10)
    if (next.frame) seeOf("runway", 5, next.frame)

    const looks = () => {
      const me = getRemote<ProfilePayload>(ME)
      const pictured = collection.data?.cards.find((card) => me?.picture?.code === `card:${card.id}`)?.rarity ?? null

      return me ? looksOf(me, pictured, friends.data?.filter((friend) => friend.status === "friend") ?? []) : []
    }
    const before = looks()
    const problem = await updateMe(next, look)

    if (!problem && next.bio === undefined && next.username === undefined) {
      const now = looks()

      // What this change did comes first, then what was already true.
      now.filter((code) => !before.includes(code)).forEach(unlock)
      now.filter((code) => before.includes(code)).forEach(unlock)
    }

    return problem
  }

  return (
    <EditPage
      challenges={challenges.data}
      collection={collection.data}
      failed={collection.failed || challenges.failed}
      isHidden={isHidden}
      isMine={isMine}
      profile={profile}
      startTab={startTab}
      onBack={onBack}
      onChallenge={onChallenge}
      onChange={change}
      onSearch={search}
      onSolve={onSolve}
    />
  )
}

/** The profile of a player with everything that opens from it. Without an id it is the player's own. */
export function ProfileScreen({ id }: { id?: string }) {
  const router = useRouter()
  const { user } = useUser()
  const isMine = !id || user?.id === id
  const { data: profile, failed, reload } = useRemote(isMine ? ME : `profile:${id}`, () => isMine ? profileGetMe() : profileFindOne(id))
  const { view, params, open, back } = useViews()
  const { claimable, countTo, revision, unlock } = useChallenges()
  const [ busy, setBusy ] = useState(false)
  const goTo = params.get("at")
  const wanted = params.get("tab") as EditTab
  const startRarity = RARITIES.find((rarity) => rarity === params.get("rarity")) ?? null
  const startTab = TABS.includes(wanted) ? wanted : isMine ? "cards" : "picture"
  const wear = useCallback((change: UpdateProfileRequest) => void updateMe(change), [])

  // Coins, cards and rewards may have changed since the last visit.
  useEffect(() => {
    if (!view) void reload()
  }, [ reload, revision, view ])

  useEffect(() => {
    if (!isMine || view) return

    const events = [ "pointerdown", "pointermove", "keydown", "scroll" ]
    let timer = setTimeout(() => unlock("statue"), STATUE_MS)

    const again = () => {
      clearTimeout(timer)
      timer = setTimeout(() => unlock("statue"), STATUE_MS)
    }

    events.forEach((name) => window.addEventListener(name, again))

    return () => {
      clearTimeout(timer)
      events.forEach((name) => window.removeEventListener(name, again))
    }
  }, [ isMine, view, unlock ])

  if (!profile) return failed ? <p className={"px-4 py-24 text-center text-[0.9375rem]/5 text-stone-300"}>{isMine ? "Could not load your profile." : "This player was not found."}</p> : <GameLoader className={"mx-auto my-24"} />

  /** Coming back opens the same tab again. */
  function solve(set: string, tab: EditTab) {
    window.history.replaceState(null, "", `?${new URLSearchParams({ ...Object.fromEntries(params), tab })}`)
    router.push(`${Private.Collection}?view=combine&set=${encodeURIComponent(set)}&from=profile`)
  }

  async function changeFriend(call: typeof friendAdd) {
    setBusy(true)
    await call(profile!.id).catch(() => null)
    await reload()
    setBusy(false)
  }

  return (
    <>
      {(view === "edit" || goTo) && (
        <div hidden={view !== "edit"}>
          <EditScreen isHidden={view !== "edit"} isMine={isMine} profile={profile} startTab={startTab} onBack={back} onChallenge={(code) => open({ view: "challenges", at: code })} onSolve={solve} />
        </div>
      )}

      {view === "challenges" && <ChallengesPage goTo={goTo} isMine={isMine} profile={profile} onBack={back} onChange={wear} />}
      {view === "cards" && <CollectionPage isMine={isMine} profile={profile} startRarity={startRarity} onBack={back} />}

      {!view && (
        <div className={"animate-in fade-in-0 duration-300"}>
          <ProfileView
            action={isMine
              ? <button className={cn("glass-island text-stone-50", PILL)} type={"button"} onClick={() => open({ view: "edit" })}>Edit profile</button>
              : <FriendButton busy={busy} status={profile.status} onAdd={() => changeFriend(friendAdd)} onRemove={() => changeFriend(friendRemove)} />}
            profile={profile}
            onPoke={isMine ? () => countTo("poke", 20) : undefined}
          >
            <ProfileStats claimable={isMine ? claimable : 0} profile={profile} onCards={() => open({ view: "cards" })} onChallenges={() => open({ view: "challenges" })} onCosmetics={() => open({ view: "edit", tab: "picture" })} onRarity={(rarity) => open({ view: "cards", rarity })} />
            {isMine && <ProfileSettings />}
          </ProfileView>
        </div>
      )}
    </>
  )
}
