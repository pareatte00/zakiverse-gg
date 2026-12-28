"use client"

import { CollectionRail, type CollectionTab, type PackType } from "@/components/game/collection-rail"
import { CollectionSortMenu, OptionGroup } from "@/components/game/collection-sort"
import type { CardEvent } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { GameLoader } from "@/components/game/game-loader"
import { GlassSearch } from "@/components/game/glass-search"
import { PackTray } from "@/components/game/pack-tray"
import { PageShell } from "@/components/game/profile/page-shell"
import { useSteps } from "@/components/game/use-steps"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { type CollectionPackPayload, profileFindCollection, type ProfilePayload } from "@/lib/api/db/api.profile"
import { RARITIES } from "@/lib/const/const.rarity"
import { useRemote } from "@/lib/hook/use-remote"
import { motion } from "framer-motion"
import { useCallback, useEffect, useMemo, useState } from "react"

const SHOWS = [ { value: "all", label: "All" }, { value: "owned", label: "Owned" }, { value: "missing", label: "Not owned" } ] as const
const SORTS = [ { value: "rarity", label: "Rarest" }, { value: "name", label: "A to Z" } ] as const
const has = (text: string, search: string) => text.toLowerCase().includes(search.trim().toLowerCase())

interface CollectionPageProps {
  profile:     ProfilePayload
  isMine:      boolean
  /** Opens with only this rarity. */
  startRarity: Rarity | null
  onBack:      () => void
}

/** The Collection page of any player: their cards, or their packs and what is in them. */
export function CollectionPage({ profile, isMine, startRarity, onBack }: CollectionPageProps) {
  const { search: onSearch, unlock } = useChallenges()
  const { data, failed } = useRemote(`collection:${profile.id}`, () => profileFindCollection(profile.id))
  const [ tab, setTab ] = useState<CollectionTab>("cards")
  const [ pack, setPack ] = useState<CollectionPackPayload | null>(null)
  const [ search, setSearch ] = useState("")
  const [ rarity, setRarity ] = useState(startRarity)
  const [ packType, setPackType ] = useState<PackType | null>(null)
  const [ event, setEvent ] = useState<CardEvent | null>(null)
  const [ show, setShow ] = useState<"all" | "owned" | "missing">("all")
  const [ sort, setSort ] = useState<"rarity" | "name">("rarity")
  const isPackList = tab === "packs" && !pack
  const from = useMemo(() => {
    const inPack = pack && new Set(pack.card_ids)

    return data?.cards.filter((card) => !inPack || inPack.has(card.id)) ?? []
  }, [ data, pack ])
  const cards = useMemo(() => from
    .filter((card) => (
      (!rarity || card.rarity === rarity)
      && (!event || card.event === event)
      && (show === "all" || (card.level !== null) === (show === "owned"))
      && (has(card.name, search) || has(card.anime.title, search) || has(card.tag_name, search))
    ))
    .sort((a, b) => (sort === "rarity" ? RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) : 0) || a.name.localeCompare(b.name)), [ event, from, rarity, search, show, sort ])
  const packs = data?.packs.filter((item) => has(item.name, search) && (!packType || !!item.event === (packType === "event")) && (!event || item.event === event)) ?? []
  const { room, more } = useSteps(cards.length, [ pack?.id, search, rarity, event, show, sort ].join())

  useEffect(() => {
    scrollTo(0, 0)
  }, [ tab, pack ])

  const openPack = (next: CollectionPackPayload | null) => {
    setPack(next)
    setSearch("")
    setRarity(null)
  }
  const goBack = useCallback(() => {
    if (pack) setPack(null)
    else onBack()
  }, [ onBack, pack ])

  return (
    <PageShell
      title={pack?.name ?? (isMine ? "Cards" : `${profile.username}'s cards`)}
      trailing={data && (
        <span className={"shrink-0 pr-2 text-[1.0625rem]/5.5 font-semibold tabular-nums text-stone-50"}>
          {from.filter((card) => card.level !== null).length}
          <span className={"text-stone-400"}>{` / ${from.length}`}</span>
        </span>
      )}
      onBack={goBack}
    >
      <CollectionRail
        packType={packType}
        rarity={rarity}
        tab={tab}
        onPackTypeChange={isPackList ? (next) => setPackType(next === packType ? null : next) : undefined}
        onRarityChange={isPackList ? undefined : (next) => setRarity(next === rarity ? null : next)}
        onTabChange={(next) => {
          setTab(next)
          openPack(null)
        }}
      />

      {/* At least as high as the bar on the left */}
      <div className={"flex min-h-[75dvh] flex-col gap-3 py-3 pl-20 pr-4"}>
        <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 flex items-center gap-2"}>
          <GlassSearch
            placeholder={isPackList ? "Packs" : "Cards"}
            value={search}
            onChange={(text) => {
              setSearch(text)
              onSearch(text)
            }}
          />

          <CollectionSortMenu changed={!isPackList && (show !== "all" || sort !== "rarity")} event={event} onEventChange={setEvent}>
            {!isPackList && <OptionGroup label={"Show"} options={[ ...SHOWS ]} value={show} onChange={setShow} />}
            {!isPackList && <OptionGroup label={"Sort by"} options={[ ...SORTS ]} value={sort} onChange={setSort} />}
          </CollectionSortMenu>
        </div>

        {!data && !failed && <GameLoader className={"mx-auto my-16"} />}

        {data && (isPackList
          ? <div className={"grid grid-cols-2 gap-3"}>{packs.map((item) => <PackTray key={item.id} pack={item} onClick={() => openPack(item)} />)}</div>
          : <div className={"grid grid-cols-3 gap-x-3 gap-y-6 small:grid-cols-2"}>{cards.slice(0, room).map((card) => <GameCard noParticles anime={card.anime.title} backgroundImage={card.config?.background_image} event={card.event} image={card.image} key={card.id} level={card.level} missing={card.level === null} name={card.name} rarity={card.rarity} tag={card.tag_name || undefined} />)}</div>)}

        {!isPackList && more}
        {data && !isMine && tab === "cards" && !more && cards.length === from.length && <motion.div className={"h-px"} onViewportEnter={() => unlock("snoop")} />}
        {(failed || (data && (isPackList ? packs : cards).length === 0)) && <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{failed ? "Could not load the cards." : "Nothing found."}</p>}
      </div>
    </PageShell>
  )
}
