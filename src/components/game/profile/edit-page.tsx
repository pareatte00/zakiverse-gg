"use client"

import { RailButton } from "@/components/game/collection-rail"
import { CollectionSortMenu, OptionGroup } from "@/components/game/collection-sort"
import type { CardEvent } from "@/components/game/event-effect"
import { CARD_RING, GameCard } from "@/components/game/game-card"
import { GameIcon } from "@/components/game/game-icon"
import { GameLoader } from "@/components/game/game-loader"
import { GlassSearch } from "@/components/game/glass-search"
import { Cover, Picture } from "@/components/game/profile/art"
import { Avatar, frameName } from "@/components/game/profile/avatar"
import { NameAndBio } from "@/components/game/profile/name-and-bio"
import { OriginBar } from "@/components/game/profile/origin-bar"
import { PageShell } from "@/components/game/profile/page-shell"
import { ShowcaseBar, type Spots } from "@/components/game/profile/showcase-bar"
import { useSteps } from "@/components/game/use-steps"
import type { ChallengePayload } from "@/lib/api/db/api.challenge"
import type { ArtPayload, CollectionCardPayload, CollectionPayload, ProfilePayload, UpdateProfileRequest } from "@/lib/api/db/api.profile"
import { isCombine, isFrame } from "@/lib/challenge"
import { RARITIES } from "@/lib/const/const.rarity"
import { useSetAnime } from "@/lib/hook/use-set-anime"
import { type CosmeticKind, cosmeticOf, COSMETICS } from "@/lib/cosmetics"
import { SHOWCASE_SIZE } from "@/lib/silly"
import { cn } from "@/lib/utils"
import { motion, MotionConfig } from "framer-motion"
import Image from "next/image"
import { type ReactNode, useEffect, useMemo, useState } from "react"

export type EditTab = "cards" | "picture" | "cover" | "frame" | "title" | "bio"

const TABS: { value: EditTab, label: string, icon: string }[] = [
  { value: "cards", label: "Favorite cards", icon: "/nav/favorite.svg" },
  { value: "picture", label: "Picture", icon: "/nav/picture.svg" },
  { value: "cover", label: "Cover", icon: "/nav/cover.svg" },
  { value: "frame", label: "Frame", icon: "/nav/frame.svg" },
  { value: "title", label: "Title", icon: "/nav/title.svg" },
  { value: "bio", label: "Name and bio", icon: "/nav/pencil.svg" },
]
const SORTS = [ { value: "rarity", label: "Rarest" }, { value: "name", label: "A to Z" } ] as const
const SHOWS = [ { value: "all", label: "All" }, { value: "owned", label: "Owned" }, { value: "missing", label: "Not owned" } ] as const
const PICTURES = "grid grid-cols-3 gap-x-2 gap-y-5 pt-1"
const COVERS = "grid grid-cols-2 gap-x-2.5 gap-y-4"
const FRAMES = "grid grid-cols-2 gap-2.5"
const HEADING = "flex items-baseline gap-2 text-[1.0625rem]/5.5 font-semibold text-stone-50"
const has = (text: string, search: string) => text.toLowerCase().includes(search.trim().toLowerCase())
/** Shows which one is chosen on top of any kind of picture. */
const Ring = ({ on, className }: { on: boolean, className?: string }) => <span className={cn("pointer-events-none absolute inset-0 ring-3 ring-inset", on ? "ring-amber-300" : "ring-transparent", className)} />
const Empty = ({ children }: { children: string }) => <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-400"}>{children}</p>
/** The lock sits by the name, so the art can be seen in full. */
const Name = ({ locked, className, children }: { locked: boolean, className?: string, children: string }) => (
  <span className={cn("text-[0.8125rem]/4.5 font-medium text-stone-200", className)}>
    {locked && <GameIcon className={"mr-0.5 inline-block align-[-0.15em]"} name={"lock"} size={14} />}
    {children}
  </span>
)
/** Not owned yet: a bit grey, but still easy to see. */
const LOCKED = "opacity-65 grayscale-60"

/** Something to choose from. from is the challenge that gives it, null for cards and packs. */
interface Choice extends ArtPayload { name: string, isOwned: boolean, from: string | null }

/** The same change, with how it looks before the API has answered. */
export type OnEdit = (change: UpdateProfileRequest, look?: Partial<ProfilePayload>) => Promise<string | null>

interface EditPageProps {
  profile:     ProfilePayload
  /** undefined while they load. */
  collection:  CollectionPayload | undefined
  challenges:  ChallengePayload[] | undefined
  failed:      boolean
  onChange:    OnEdit
  onBack:      () => void
  onSearch:    (text: string) => void
  /** Opens the challenge that gives something. */
  onChallenge: (challenge: string) => void
  /** True while a challenge is open on top. The page stays, so nothing chosen gets lost. */
  isHidden:    boolean
  /** Somebody else's can be looked at, not changed. */
  isMine:      boolean
  startTab:    EditTab
}

const NO_CARDS: CollectionCardPayload[] = []
const NO_PACKS: CollectionPayload["packs"] = []
const NO_CHALLENGES: ChallengePayload[] = []

/** Works like the Collection page: what to change on the left, search on top, and everything to choose from below. */
export function EditPage({ profile, collection, challenges = NO_CHALLENGES, failed, onChange, onBack, onSearch, onChallenge, isHidden, isMine, startTab }: EditPageProps) {
  const [ tab, setTab ] = useState<EditTab>(startTab)
  const [ search, setSearch ] = useState("")
  const [ sort, setSort ] = useState<"rarity" | "name">("rarity")
  const [ event, setEvent ] = useState<CardEvent | null>(null)
  const [ anime, setAnime ] = useState<string | null>(null)
  const animeOf = useSetAnime()
  const [ show, setShow ] = useState<"all" | "owned" | "missing">("all")
  const { cards: allCards = NO_CARDS, packs: allPacks = NO_PACKS } = collection ?? {}
  const isLoading = !failed && (!collection || challenges === NO_CHALLENGES)
  const cards = useMemo(() => allCards
    .filter((card) => (event === null || card.event === event) && (!anime || card.anime.title === anime) && (has(card.name, search) || has(card.anime.title, search)))
    .sort((a, b) => (sort === "rarity" ? RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) : 0) || a.name.localeCompare(b.name)), [ allCards, anime, event, search, sort ])
  const animes = useMemo(() => [ ...new Set([ ...allCards.map((card) => card.anime.title), ...animeOf.values() ]) ].sort(), [ allCards, animeOf ])
  /** What comes from a challenge only has an anime when its cards do. */
  const isOfAnime = (code: string) => !anime || animeOf.get(code) === anime
  const owned = cards.filter((card) => card.level !== null)
  // Kept apart from the profile until Save.
  const [ spots, setSpots ] = useState<Spots>(() => Array.from({ length: SHOWCASE_SIZE }, (_, i) => profile.showcase_card_ids[i] ?? null))
  const [ spot, setSpot ] = useState(() => profile.showcase_card_ids.length % SHOWCASE_SIZE)
  const [ isLeaving, setIsLeaving ] = useState(false)
  const [ isSaving, setIsSaving ] = useState(false)
  const [ error, setError ] = useState<string | null>(null)
  const chosen = spots.filter((id) => id !== null)
  const isChanged = chosen.join() !== profile.showcase_card_ids.join()
  const label = TABS.find((item) => item.value === tab)?.label ?? ""
  const isCardTab = tab === "cards" || tab === "picture" || tab === "cover"
  const earned = useMemo(() => new Set(challenges.filter((item) => item.is_earned).map((item) => item.code)), [ challenges ])
  // Something that was tapped but not put on.
  const [ peek, setPeek ] = useState<string | null>(null)
  const worn = { cards: null, picture: profile.picture?.code, cover: profile.cover?.code, frame: profile.frame, title: profile.title?.code, bio: null }[tab] ?? null
  /** Our own art of one kind, as far as its challenge is in the game. What a set of cards gives stays a secret until it is solved. */
  const ownArt = (kind: CosmeticKind): Choice[] => COSMETICS
    .filter((item) => item.kind === kind && challenges.some((challenge) => challenge.code === item.from && (challenge.is_earned || !isCombine(challenge))) && isOfAnime(item.from) && has(item.name, search))
    .map((item) => ({ code: item.code, image: null, name: item.name, from: item.from, isOwned: earned.has(item.from) }))

  function choices(): Choice[] {
    if (tab === "title") {
      return challenges.filter((item) => !isFrame(item) && isOfAnime(item.code) && has(item.label, search))
        .map((item) => ({ code: item.code, image: item.icon, name: item.label, from: item.code, isOwned: item.is_earned }))
    }

    if (tab === "frame") {
      const plain = challenges.filter((item) => isFrame(item) && isOfAnime(item.code) && has(frameName(item.code), search))
        .map((item) => ({ code: item.code, image: null, name: frameName(item.code), from: item.code, isOwned: item.is_earned }))

      return [ ...plain, ...ownArt("frame") ]
    }
    if (tab !== "picture" && tab !== "cover") return []

    const packs = tab === "cover" ? allPacks.filter((pack) => has(pack.name, search) && (event === null || pack.event === event) && (!anime || allCards.some((card) => card.anime.title === anime && pack.card_ids.includes(card.id)))) : []

    return [
      ...event === null ? ownArt(tab) : [],
      ...packs.map((pack) => ({ code: `pack:${pack.id}`, image: pack.image, name: pack.name, from: null, isOwned: pack.owned_cards > 0 })),
      ...cards.map((card) => ({ code: `card:${card.id}`, image: card.image, name: card.name, from: null, isOwned: card.level !== null })),
    ]
  }

  const all = choices()
  const { room, more } = useSteps(tab === "cards" ? owned.length : all.length, [ tab, search, sort, event, anime, show ].join())
  // Where the one that is worn or was tapped comes from.
  const look = peek ?? worn
  const from = look && (cosmeticOf(look)?.from ?? (tab === "frame" || tab === "title" ? look : null))
  const challenge = from ? challenges.find((item) => item.code === from && isFrame(item) === (tab === "frame" && from === look)) : undefined
  const lookName = look && (tab === "frame" ? frameName(look) : cosmeticOf(look)?.name ?? challenge?.label)
  const [ kind, id ] = look?.split(":") ?? []
  const lookCard = kind === "card" ? allCards.find((card) => card.id === id) : undefined
  const fromPack = kind === "pack" ? allPacks.find((pack) => pack.id === id) : lookCard && allPacks.find((pack) => pack.card_ids.includes(lookCard.id))
  const isMissing = lookCard ? lookCard.level === null : fromPack?.owned_cards === 0

  // Newer browsers return a promise from scrollTo, which an effect must not return.
  useEffect(() => {
    scrollTo(0, 0)
  }, [ tab ])

  /** Puts it on. What is not owned opens its challenge or says which pack it is in, like everything of somebody else. */
  function pick({ code, image, name, from: lockedBy, isOwned }: Choice) {
    if (isMine && !isOwned && lockedBy) {
      onChallenge(lockedBy)

      return
    }

    if (!isMine || !isOwned) {
      setPeek(code)

      return
    }

    setPeek(null)

    const art = { code, image }

    if (tab === "picture") void onChange({ picture: code }, { picture: art })
    if (tab === "cover") void onChange({ cover: code }, { cover: art })
    if (tab === "frame") void onChange({ frame: code }, { frame: code })
    if (tab === "title") void onChange({ title: code }, { title: { code, label: name, icon: image ?? "" }})
  }

  // How to get something is only told on the Challenges page, so a locked one leads there.
  const labelOf = ({ name, isOwned }: Choice) => isOwned ? name : `${name}, not owned, see where to get it`
  const pictureTile = (item: Choice) => (
    <button aria-label={labelOf(item)} aria-pressed={worn === item.code} className={"flex flex-col items-center gap-2.5 text-center transition-[scale] active:scale-95"} key={item.code} type={"button"} onClick={() => pick(item)}>
      <span className={cn("block w-full max-w-18", !item.isOwned && LOCKED)}>
        <Picture lazy className={cn("aspect-square w-full outline-3 outline-offset-2", worn === item.code ? "outline-amber-300" : "outline-transparent")} picture={item} />
      </span>

      <Name className={"-mx-1 w-[calc(100%+0.5rem)]"} locked={!item.isOwned}>{item.name}</Name>
    </button>
  )
  const coverTile = (item: Choice) => (
    <button aria-label={labelOf(item)} aria-pressed={worn === item.code} className={"flex flex-col gap-1.5 text-center transition-[scale] active:scale-95"} key={item.code} type={"button"} onClick={() => pick(item)}>
      <span className={cn("relative block h-28 w-full overflow-hidden rounded-2xl", !item.isOwned && LOCKED)}>
        <Cover cover={item} />
        <Ring className={"rounded-2xl"} on={worn === item.code} />
      </span>

      <Name className={"w-full px-1"} locked={!item.isOwned}>{item.name}</Name>
    </button>
  )
  const frameTile = (item: Choice) => (
    <button aria-label={labelOf(item)} aria-pressed={worn === item.code} className={cn("flex flex-col items-center gap-3 rounded-3xl border bg-white/6 px-2 py-4 text-center transition-[scale] active:scale-95", worn === item.code ? "border-amber-300" : "border-transparent")} key={item.code} type={"button"} onClick={() => pick(item)}>
      <span className={cn("block", !item.isOwned && LOCKED)}>
        <Avatar player={{ ...profile, frame: item.code }} size={76} />
      </span>

      <Name className={"text-[0.9375rem]/5 font-semibold text-stone-50"} locked={!item.isOwned}>{item.name}</Name>
    </button>
  )
  const titleRow = (item: Choice) => (
    <button aria-label={labelOf(item)} aria-pressed={worn === item.code} className={cn("flex min-h-13 w-full items-center gap-3 rounded-2xl border bg-white/6 px-3.5 py-2.5 text-left transition-[scale] active:scale-98", worn === item.code ? "border-amber-300" : "border-transparent")} key={item.code} type={"button"} onClick={() => pick(item)}>
      <Image alt={""} className={cn("h-7.5 w-7.5 shrink-0", !item.isOwned && LOCKED)} draggable={false} height={30} src={item.image ?? ""} width={30} />
      <span className={cn("min-w-0 flex-1 text-[0.9375rem]/5 font-semibold", item.isOwned ? "text-stone-50" : "text-stone-300")}>{item.name}</span>
      {!item.isOwned && <GameIcon name={"lock"} size={20} />}
    </button>
  )

  /** What the player has, then what is left to get, as far as the filter shows them. */
  function groups(className: string, tile: (item: Choice) => ReactNode) {
    const mine = all.filter((item) => item.isOwned)
    const missing = all.filter((item) => !item.isOwned)
    const shown = [ { label: "Owned", items: show === "missing" ? [] : mine }, { label: "Not owned", items: show === "owned" ? [] : missing } ].filter(({ items }) => items.length > 0)
    let left = room

    if (shown.length === 0) return <Empty>{anime && !search ? "Nothing from this anime yet." : "Nothing found."}</Empty>

    return (
      <>
        {shown.map(({ label: name, items }) => {
          const now = items.slice(0, Math.max(0, left))

          left -= now.length
          if (now.length === 0) return null

          return (
            <section className={"pb-5 pt-2"} key={name}>
              <h3 className={HEADING}>
                {name}
                <span className={"text-[0.9375rem]/5 font-medium tabular-nums text-stone-400"}>{name === "Owned" ? `${items.length} / ${all.length}` : items.length}</span>
              </h3>

              <div className={cn("mt-3", className)}>{now.map(tile)}</div>
            </section>
          )
        })}

        {more}
      </>
    )
  }

  /** Fills the chosen spot and moves on to the next. The same card may take more than one. */
  function chooseCard(card: CollectionCardPayload) {
    setIsLeaving(false)
    setSpots(spots.map((current, i) => i === spot ? card.id : current))
    setSpot((spot + 1) % SHOWCASE_SIZE)
  }

  /** A second tap on the chosen spot empties it. */
  function chooseSpot(next: number) {
    setSpot(next)
    if (next === spot) setSpots(spots.map((current, i) => i === spot ? null : current))
  }

  async function save() {
    setIsSaving(true)

    const problem = await onChange({ showcase_card_ids: chosen })

    setIsSaving(false)
    setError(problem)
    if (!problem) onBack()
  }

  function goBack() {
    if (isHidden) return

    if (!isChanged) {
      onBack()

      return
    }

    setTab("cards")
    setIsLeaving(true)
  }

  return (
    <PageShell
      title={isMine ? label : `${profile.username}'s ${label.toLowerCase()}s`}
      trailing={tab !== "cards" && <Avatar player={profile} size={40} />}
      onBack={goBack}
    >
      <MotionConfig reducedMotion={"user"}>
        <motion.nav layoutRoot aria-label={"What to change"} className={"pointer-events-none fixed left-1/2 top-[calc(5.75rem+var(--safe-top))] z-30 w-full max-w-[480px] -translate-x-1/2 pl-4"}>
          <div className={"glass-island pointer-events-auto flex w-13 flex-col items-center gap-0.5 py-[3px]"}>
            {TABS.filter(({ value }) => isMine || (value !== "cards" && value !== "bio")).map((item) => (
              <RailButton
                active={tab === item.value}
                group={"edit"}
                icon={item.icon}
                key={item.value}
                label={item.label}
                onClick={() => {
                  setTab(item.value)
                  setSearch("")
                  setPeek(null)
                }}
              />
            ))}
          </div>
        </motion.nav>
      </MotionConfig>

      <div className={"flex min-h-[75dvh] flex-col gap-3 py-3 pl-20 pr-4"}>
        {tab !== "bio" && (
          <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 flex items-center gap-2"}>
            <GlassSearch
              placeholder={tab === "cards" ? "Cards" : `${label}s`}
              value={search}
              onChange={(text) => {
                setSearch(text)
                onSearch(text)
              }}
            />

            <CollectionSortMenu anime={{ options: animes, value: anime, onChange: setAnime }} changed={(isCardTab && sort !== "rarity") || (tab !== "cards" && show !== "all")} event={isCardTab ? event : null} onEventChange={isCardTab ? setEvent : undefined}>
              {tab !== "cards" && <OptionGroup label={"Show"} options={[ ...SHOWS ]} value={show} onChange={setShow} />}
              {isCardTab && <OptionGroup label={"Sort by"} options={[ ...SORTS ]} value={sort} onChange={setSort} />}
            </CollectionSortMenu>
          </div>
        )}

        {isLoading && tab !== "bio" && <GameLoader className={"mx-auto my-16"} />}
        {failed && tab !== "bio" && <Empty>Could not load this. Please try again.</Empty>}

        {tab === "cards" && !isLoading && (
          <div className={"grid grid-cols-3 gap-2 small:grid-cols-2"}>
            {owned.slice(0, room).map((card) => {
              const at = spots.flatMap((current, i) => current === card.id ? i + 1 : [])

              return (
                <div className={"relative"} key={card.id}>
                  <GameCard noModal noParticles anime={card.anime.title} backgroundImage={card.config?.background_image} event={card.event} image={card.image} name={card.name} rarity={card.rarity} tag={card.tag_name || undefined} />

                  <button aria-label={card.name} aria-pressed={at.length > 0} className={"absolute inset-0 z-10 rounded-xl"} type={"button"} onClick={() => chooseCard(card)}>
                    {at.length > 0 && <span className={"pointer-events-none absolute inset-0 bg-amber-300"} style={{ clipPath: CARD_RING }} />}

                    <span className={"absolute right-2 top-2 flex flex-col gap-1"}>
                      {at.map((n) => <span className={"flex h-5.5 w-5.5 items-center justify-center rounded-full bg-amber-300 text-[0.8125rem] font-bold text-stone-950 shadow-md"} key={n}>{n}</span>)}
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {tab === "cards" && more}
        {tab === "cards" && !isLoading && !failed && owned.length === 0 && <Empty>{search || event || anime ? "No cards found." : "Open a pack to get your first cards."}</Empty>}
        {!isLoading && !failed && tab === "picture" && groups(PICTURES, pictureTile)}
        {!isLoading && !failed && tab === "cover" && groups(COVERS, coverTile)}
        {!isLoading && !failed && tab === "frame" && groups(FRAMES, frameTile)}
        {!isLoading && !failed && tab === "title" && groups("space-y-2", titleRow)}
        {tab === "bio" && <NameAndBio profile={profile} onChange={onChange} />}
      </div>

      {challenge && lookName && <OriginBar icon={"star"} name={lookName} text={`From the ${challenge.label} challenge`} onOpen={isMine ? () => onChallenge(challenge.code) : undefined} />}
      {tab !== "cards" && fromPack && <OriginBar icon={"packs"} name={lookCard?.name ?? fromPack.name} text={`${isMissing ? "Get it in" : "From"} the ${fromPack.name} pack`} />}

      {tab === "cards" && isMine && (
        <ShowcaseBar
          cards={spots.map((current) => allCards.find((card) => card.id === current) ?? profile.showcase_cards.find((card) => card.id === current))}
          error={error}
          isChanged={isChanged}
          isLeaving={isLeaving}
          isSaving={isSaving}
          spot={spot}
          onDiscard={onBack}
          onSave={save}
          onSpot={chooseSpot}
        />
      )}
    </PageShell>
  )
}
