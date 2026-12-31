/* eslint-disable @typescript-eslint/no-floating-promises */
"use client"

import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useUser } from "@/components/provider/UserProvider"
import { CardLadder } from "@/components/game/card-ladder"
import { ClaimButton } from "@/components/game/claim-button"
import { GameLoader } from "@/components/game/game-loader"
import { GameIcon } from "@/components/game/game-icon"
import { CollectionRail, type CollectionTab, type PackType } from "@/components/game/collection-rail"
import { CARD_SHOWS, CARD_SORTS, COUNT_LINE, type CardShow, type CardSort, CollectionSortMenu, DEFAULT_CARD_SORT, OptionGroup, PACK_SHOWS, type PackShow, type Series } from "@/components/game/collection-sort"
import type { CardEvent } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { LoadMore } from "@/components/game/load-more"
import { GlassSearch } from "@/components/game/glass-search"
import { PackDetail } from "@/components/game/pack-detail"
import { PackTray } from "@/components/game/pack-tray"
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import type { AnimePayload } from "@/lib/api/db/api.anime"
import { animeFindAll } from "@/lib/api/db/api.anime"
import type { CardFindAllQuery, CardPackPayload, CardPayload, CardPrizePayload, CardSortField, CardSortOrder } from "@/lib/api/db/api.card"
import { cardClaimPrizes, cardFindAll, cardFindPrizes } from "@/lib/api/db/api.card"
import type { CardTagPayload } from "@/lib/api/db/api.card-tag"
import { cardTagFindAll } from "@/lib/api/db/api.card-tag"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { packFindAll } from "@/lib/api/db/api.pack"
import { cn } from "@/lib/utils"
import { Check, X } from "lucide-react"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"

type SearchMode = "card" | "anime" | "tag"

interface OpenPack extends CardPackPayload {
  /** Opened from a card, so going back returns to the cards. */
  fromCard: boolean
}

const PAGE_LIMIT = 24

/** Turns the cards of the collection into something to choose from. */
export interface CardPicker {
  /** The ids of the chosen cards. */
  picked: string[]
  /** No room for another one. */
  isFull: boolean
  /** Where to start looking. */
  anime?: { id: string, name: string }
  /** Also cards the player does not have. Only for the test page. */
  all?:   boolean
  onPick: (card: CardPayload) => void
}

/** All cards and packs. With a picker it lists only cards, and a tap chooses one. */
export function CollectionScreen({ picker, onCombine }: { picker?: CardPicker, onCombine?: () => void }) {
  const [ tab, setTab ] = useState<CollectionTab>("cards")
  // ── Cards state ──
  const [ cards, setCards ] = useState<CardPayload[]>([])
  const [ cardPage, setCardPage ] = useState(1)
  const [ hasMoreCards, setHasMoreCards ] = useState(false)
  const [ cardTotal, setCardTotal ] = useState(0)
  const [ ownedTotal, setOwnedTotal ] = useState(0)
  const [ cardsLoading, setCardsLoading ] = useState(true)
  // ── Prizes for cards at the top level ──
  const { setCoin } = useUser()
  const [ prizes, setPrizes ] = useState<CardPrizePayload | null>(null)
  const [ claiming, setClaiming ] = useState(false)
  const [ claimFailed, setClaimFailed ] = useState(false)
  // ── Cards filters ──
  const [ searchMode, setSearchMode ] = useState<SearchMode>("card")
  const [ search, setSearch ] = useState("")
  const [ debouncedSearch, setDebouncedSearch ] = useState("")
  const [ rarity, setRarity ] = useState<Rarity | null>(picker ? null : "common")
  const [ sort, setSort ] = useState<CardSort>(DEFAULT_CARD_SORT)
  const [ show, setShow ] = useState<CardShow>("all")
  const [ cardEvent, setCardEvent ] = useState<CardEvent | null>(null)
  /** For the cards and the packs alike. No event is in a series, so only one of the two is on. */
  const [ series, setSeries ] = useState<Series | null>(null)
  const poolId = series?.id
  const [ tagId, setTagId ] = useState<string | null>(null)
  const [ tagName, setTagName ] = useState<string | null>(null)
  const { search: onSearch } = useChallenges()
  const [ tags, setTags ] = useState<CardTagPayload[]>([])
  // ── Anime filter ──
  const [ animeId, setAnimeId ] = useState<string | null>(picker?.anime?.id ?? null)
  const [ animeName, setAnimeName ] = useState<string | null>(picker?.anime?.name ?? null)
  const [ animes, setAnimes ] = useState<AnimePayload[]>([])
  // ── Autocomplete dropdown ──
  const [ dropdownOpen, setDropdownOpen ] = useState(false)
  // ── Packs state ──
  const [ packs, setPacks ] = useState<PackPayload[]>([])
  const [ packPage, setPackPage ] = useState(1)
  const [ hasMorePacks, setHasMorePacks ] = useState(false)
  const [ packTotal, setPackTotal ] = useState(0)
  const [ packsLoading, setPacksLoading ] = useState(true)
  // ── Pack search ──
  const [ packSearch, setPackSearch ] = useState("")
  const [ debouncedPackSearch, setDebouncedPackSearch ] = useState("")
  const [ packType, setPackType ] = useState<PackType | null>("normal")
  const [ packShow, setPackShow ] = useState<PackShow>("all")
  const [ packEvent, setPackEvent ] = useState<CardEvent | null>(null)
  // ── Pack detail (view cards inside a pack) ──
  const [ selectedPack, setSelectedPack ] = useState<OpenPack | null>(null)
  const [ packRarity, setPackRarity ] = useState<Rarity | null>(null)
  const initializedCards = useRef(false)
  // ── Choosing cards: only from the player's own, and no event cards, which not everybody could get ──
  const isPicking = !!picker
  const shown: CardShow = picker ? picker.all ? "all" : "owned" : show
  const latestCardFetch = useRef(0)
  const latestPackFetch = useRef(0)
  const initializedPacks = useRef(false)

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)

    return () => clearTimeout(timer)
  }, [ search ])

  // ── Debounce pack search ──
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedPackSearch(packSearch), 300)

    return () => clearTimeout(timer)
  }, [ packSearch ])

  // ── Fetch animes on debounced search in anime mode (server-side search) ──
  useEffect(() => {
    if (searchMode !== "anime" || !debouncedSearch) {
      if (searchMode === "anime") setAnimes([])

      return
    }

    let cancelled = false

    void (async () => {
      const { response } = await animeFindAll({ page: 1, page_size: 20, search: debouncedSearch })

      if (!cancelled) setAnimes(response?.payload ?? [])
    })()

    return () => {
      cancelled = true
    }
  }, [ searchMode, debouncedSearch ])

  // ── Fetch tags on debounced search in tag mode (server-side search) ──
  useEffect(() => {
    if (searchMode !== "tag" || !debouncedSearch) {
      if (searchMode === "tag") setTags([])

      return
    }

    void (async () => {
      const { response } = await cardTagFindAll({ page: 1, page_size: 20, search: debouncedSearch })

      setTags(response?.payload ?? [])
    })()
  }, [ searchMode, debouncedSearch ])

  // ── Card search — only tracks debouncedSearch when in card mode ──
  const cardSearch = searchMode === "card" ? debouncedSearch : ""
  // ── Fetch cards ──
  const fetchCards = useCallback(async (page: number, append: boolean) => {
    const fetchId = ++latestCardFetch.current

    if (page === 1) setCardsLoading(true)

    const [ sortBy, sortDirection ] = sort.split(" ") as [ CardSortField, CardSortOrder ]
    const query: CardFindAllQuery = { page, page_size: PAGE_LIMIT, sort_by: sortBy, sort_direction: sortDirection }

    if (cardSearch) query.search = cardSearch
    if (rarity) query.rarity = rarity
    if (tagId) query.tag_id = tagId
    if (animeId) query.anime_id = animeId
    if (poolId) query.pool_id = poolId
    if (cardEvent) query.event = cardEvent
    if (isPicking) query.is_event = false
    if (shown !== "all") query.owned = shown === "owned"

    // The list says how many cards match; how many of those are owned takes one more look.
    const [ { response }, owned ] = await Promise.all([
      cardFindAll(query),
      page === 1 && shown === "all" ? cardFindAll({ ...query, page_size: 1, owned: true }) : null,
    ])

    // The filters changed while this was loading; the newer request fills the list.
    if (fetchId !== latestCardFetch.current) return true
    // Keep the list as it is, so the same page can be asked for again.
    if (append && !response?.payload) return false

    const payload = response?.payload ?? []
    const totalPages = response?.meta?.total_pages ?? 0

    if (append) setCards((prev) => [ ...prev, ...payload ])
    else setCards(payload)

    setCardTotal(response?.meta?.total_items ?? 0)
    if (owned) setOwnedTotal(owned.response?.meta?.total_items ?? 0)

    setCardPage(page)
    setHasMoreCards(page < totalPages)
    setCardsLoading(false)

    return true
  }, [ animeId, cardEvent, cardSearch, isPicking, poolId, rarity, shown, sort, tagId ])

  // ── Refetch cards when filters change ──
  useEffect(() => {
    if (!initializedCards.current) {
      initializedCards.current = true
    }

    fetchCards(1, false)
  }, [ fetchCards ])

  // ── Fetch prizes ──
  const fetchPrizes = useCallback(async () => {
    const { response } = await cardFindPrizes()

    if (response?.payload) setPrizes(response.payload)
  }, [])

  useEffect(() => {
    void fetchPrizes()
  }, [ fetchPrizes ])

  async function claimPrizes() {
    if (claiming) return

    setClaiming(true)
    setClaimFailed(false)

    const answer = await cardClaimPrizes().catch(() => null)
    const coin = answer?.response?.payload?.coin

    if (coin === undefined) setClaimFailed(true)
    else setCoin(coin)

    // Also after a failure: another device may have claimed them.
    await fetchPrizes()
    setClaiming(false)
  }

  // ── Fetch packs ──
  const fetchPacks = useCallback(async (page: number, append: boolean) => {
    if (page === 1) setPacksLoading(true)

    const fetchId = ++latestPackFetch.current
    const { response } = await packFindAll({
      page,
      page_size: PAGE_LIMIT,
      search:    debouncedPackSearch || undefined,
      event:     packEvent ?? undefined,
      is_event:  packType ? packType === "event" : undefined,
      is_open:   packShow === "open" || undefined,
      pool_id:   poolId,
    })

    if (fetchId !== latestPackFetch.current) return true
    if (append && !response?.payload) return false

    const payload = response?.payload ?? []
    const meta = response?.meta

    if (append) setPacks((prev) => [ ...prev, ...payload ])
    else setPacks(payload)

    setPackTotal(meta?.total_items ?? 0)
    setPackPage(page)
    setHasMorePacks(meta ? page < meta.total_pages : false)
    setPacksLoading(false)

    return true
  }, [ debouncedPackSearch, packEvent, packShow, packType, poolId ])

  // ── Refetch packs when search changes ──
  useEffect(() => {
    if (tab !== "packs") return

    if (!initializedPacks.current) {
      initializedPacks.current = true
    }

    fetchPacks(1, false)
  }, [ tab, fetchPacks ])

  // ── Open pack detail ──
  function openPack(pack: CardPackPayload, fromCard: boolean) {
    setTab("packs")
    setSelectedPack({ id: pack.id, name: pack.name, fromCard })
    setPackRarity(null)
    window.scrollTo(0, 0)
  }

  function handlePackDetailBack() {
    if (selectedPack?.fromCard) setTab("cards")

    setSelectedPack(null)
    setPackRarity(null)
  }

  // ── Search mode helpers ──
  const SEARCH_MODES: SearchMode[] = [ "card", "anime", "tag" ]

  function cycleSearchMode() {
    const idx = SEARCH_MODES.indexOf(searchMode)

    setSearchMode(SEARCH_MODES[(idx + 1) % SEARCH_MODES.length])
    setSearch("")
    setDropdownOpen(false)
  }

  function handleAnimeSelect(anime: AnimePayload) {
    setAnimeId(anime.id)
    setAnimeName(anime.title)
    setDropdownOpen(false)
    setTagId(null)
    setTagName(null)
  }

  function handleAnimeClear() {
    setAnimeId(null)
    setAnimeName(null)
    setRarity(picker ? null : "common")
  }

  function handleTagSelect(tag: CardTagPayload) {
    setTagId(tag.id)
    setTagName(tag.name)
    setDropdownOpen(false)
    setAnimeId(null)
    setAnimeName(null)
  }

  function handleTagClear() {
    setTagId(null)
    setTagName(null)
    setRarity(picker ? null : "common")
  }

  function handlePackTypeClick(type: PackType) {
    // Tapping the chosen kind again shows every pack.
    setPackType((current) => current === type ? null : type)
    setPackEvent(null)
    if (type === "event") setSeries(null)
  }

  function handleSeriesChange(next: Series | null) {
    setSeries(next)
    if (!next) return

    setCardEvent(null)
    setPackEvent(null)
    setPackType("normal")
  }

  function handleCardEventChange(event: CardEvent | null) {
    setCardEvent(event)
    if (event) setSeries(null)
  }

  function handlePackEventChange(event: CardEvent | null) {
    setPackEvent(event)

    if (event) {
      setPackType("event")
      setSeries(null)
    }
  }

  // ── Show rarity sidebar when: cards tab OR pack detail view ──
  const showRarityFilters = tab === "cards" || (tab === "packs" && selectedPack !== null)
  const activeRarity = tab === "cards" ? rarity : packRarity
  const handleRarityClick = (r: Rarity) => {
    // Tapping the chosen rarity again shows every rarity.
    const toggle = (current: Rarity | null) => current === r ? null : r

    if (tab === "cards") {
      setRarity(toggle)
    }
    else {
      setPackRarity(toggle)
    }
  }

  return (
    <div className={"flex min-h-full"}>
      <CollectionRail
        packType={packType}
        rarity={activeRarity}
        tab={tab}
        onCombine={tab === "cards" ? onCombine : undefined}
        onPackTypeChange={tab === "packs" && !selectedPack ? handlePackTypeClick : undefined}
        onRarityChange={showRarityFilters ? handleRarityClick : undefined}
        onTabChange={picker ? undefined : setTab}
      />

      {/* ── Content ── */}
      <div className={"flex min-w-0 flex-1 flex-col gap-3 py-3 pl-20 pr-4"}>
        {/* ── Cards tab ── */}
        {tab === "cards" && (
          <>
            {/* Active anime chip (inline, search bar stays below) */}
            {animeId && (
              <div className={"flex h-11 items-center gap-2 rounded-full bg-violet-500/10 pl-3 ring-1 ring-violet-500/20"}>
                <GameIcon name={"anime"} size={18} />
                <span className={"flex-1 truncate text-[0.8125rem]/4.5 font-medium text-violet-300"}>{animeName}</span>

                <button
                  aria-label={"Clear anime"}
                  className={"flex h-11 w-11 items-center justify-center rounded-full text-violet-300 hover:bg-violet-500/20 hover:text-violet-300"}
                  onClick={handleAnimeClear}
                >
                  <X className={"h-4 w-4"} />
                </button>
              </div>
            )}

            {/* Active tag chip (inline, search bar stays below) */}
            {!animeId && tagId && (
              <div className={"flex h-11 items-center gap-2 rounded-full bg-amber-500/10 pl-3 ring-1 ring-amber-500/20"}>
                <GameIcon name={"tag"} size={18} />
                <span className={"flex-1 truncate text-[0.8125rem]/4.5 font-medium text-amber-300"}>{tagName}</span>

                <button
                  aria-label={"Clear tag"}
                  className={"flex h-11 w-11 items-center justify-center rounded-full text-amber-300 hover:bg-amber-500/20 hover:text-amber-300"}
                  onClick={handleTagClear}
                >
                  <X className={"h-4 w-4"} />
                </button>
              </div>
            )}

            {/* Unified search with icon-only mode toggle */}
            <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 flex items-center gap-2"}>
              <Command className={"h-auto min-w-0 flex-1 overflow-visible bg-transparent"} shouldFilter={false}>
                <div className={"glass-island flex h-12 items-center"}>
                  {/* Mode toggle — icon only */}
                  <button
                    aria-label={`Searching by ${searchMode}, tap to change`}
                    className={"flex h-full w-13 shrink-0 items-center justify-center rounded-l-full border-r border-white/15 pl-1 transition-colors hover:bg-white/10"}
                    onClick={cycleSearchMode}
                  >
                    <GameIcon name={searchMode === "card" ? "search" : searchMode} size={20} />
                  </button>

                  <input
                    className={"h-full w-full min-w-0 bg-transparent px-3 text-[0.9375rem]/5 text-stone-50 placeholder:text-stone-400 focus:outline-none"}
                    placeholder={
                      searchMode === "card" ? "Cards" : searchMode === "anime" ? "Anime" : "Tags"
                    }
                    type={"text"}
                    value={search}
                    onBlur={() => { if (searchMode !== "card") setTimeout(() => setDropdownOpen(false), 150) }}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      onSearch(e.target.value)
                      if (searchMode !== "card" && !dropdownOpen) setDropdownOpen(true)
                    }}
                    onFocus={() => { if (searchMode !== "card") setDropdownOpen(true) }}
                  />

                  {search && (
                    <button
                      aria-label={"Clear search"}
                      className={"flex h-full w-11 shrink-0 items-center justify-center text-stone-300 hover:text-stone-200"}
                      onClick={() => setSearch("")}
                    >
                      <X className={"h-4 w-4"} />
                    </button>
                  )}
                </div>

                {/* Anime autocomplete dropdown */}
                {searchMode === "anime" && dropdownOpen && search.length > 0 && (
                  <CommandList className={"glass-panel absolute inset-x-0 top-full z-30 mt-2 max-h-64"}>
                    <CommandEmpty className={"py-4 text-center text-[0.8125rem]/4.5 text-stone-400"}>No anime found.</CommandEmpty>

                    <CommandGroup>
                      {animes.map((anime) => (
                        <CommandItem
                          className={"min-h-11 gap-2 px-3 py-2 text-[0.8125rem]/4.5 text-stone-300 data-[selected=true]:bg-white/10 data-[selected=true]:text-stone-200"}
                          key={anime.id}
                          value={anime.title}
                          onSelect={() => handleAnimeSelect(anime)}
                        >
                          {anime.cover_image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              alt={anime.title}
                              className={"h-7 w-5 rounded object-cover"}
                              src={anime.cover_image}
                            />
                          )}

                          <span className={"truncate"}>{anime.title}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                )}

                {/* Tag autocomplete dropdown */}
                {searchMode === "tag" && dropdownOpen && search.length > 0 && (
                  <CommandList className={"glass-panel absolute inset-x-0 top-full z-30 mt-2 max-h-64"}>
                    <CommandEmpty className={"py-4 text-center text-[0.8125rem]/4.5 text-stone-400"}>No tags found.</CommandEmpty>

                    <CommandGroup>
                      {tags.map((tag) => (
                        <CommandItem
                          className={"min-h-11 gap-2 px-3 py-2 text-[0.8125rem]/4.5 text-stone-300 data-[selected=true]:bg-white/10 data-[selected=true]:text-stone-200"}
                          key={tag.id}
                          value={tag.name}
                          onSelect={() => handleTagSelect(tag)}
                        >
                          <GameIcon name={"tag"} size={18} />
                          <span className={"truncate"}>{tag.name}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                )}
              </Command>

              <CollectionSortMenu
                changed={sort !== DEFAULT_CARD_SORT || (!picker && show !== "all")}
                event={cardEvent}
                series={{ value: series, onChange: handleSeriesChange }}
                onEventChange={picker ? undefined : handleCardEventChange}
              >
                {!picker && <OptionGroup label={"Show"} options={CARD_SHOWS} value={show} onChange={setShow} />}
                <OptionGroup label={"Sort by"} options={CARD_SORTS} value={sort} onChange={setSort} />
              </CollectionSortMenu>
            </div>

            {!picker && !!prizes?.coin && (
              <ClaimButton claiming={claiming} className={"h-11 w-full"} onClick={claimPrizes}>
                <span className={"flex items-center gap-2"}>
                  {claimFailed ? "Try again" : "Claim all"}

                  <span className={"flex items-center gap-1 tabular-nums"}>
                    <Image alt={"Coins"} height={20} src={"/coin.svg"} width={20} />
                    {prizes.coin.toLocaleString("en-US")}
                  </span>
                </span>
              </ClaimButton>
            )}

            {!cardsLoading && cardTotal > 0 && (
              <p className={COUNT_LINE}>
                {series && `Series ${series.letter} · `}
                {picker ? `${cardTotal} ${cardTotal === 1 ? "card" : "cards"}` : show === "all" ? `${ownedTotal} of ${cardTotal} owned` : `${cardTotal} ${show}`}
              </p>
            )}

            {/* Cards grid */}
            {cardsLoading
              ? (
                <div className={"flex flex-col items-center justify-center py-16"}>
                  <GameLoader />
                  <p className={"mt-2 text-[0.8125rem]/4.5 text-stone-400"}>Loading cards...</p>
                </div>
              )
              : cards.length === 0
                ? (
                  <div className={"flex flex-col items-center justify-center py-16"}>
                    <p className={"text-[0.9375rem]/5 text-stone-400"}>No cards found.</p>
                  </div>
                )
                : (
                  <>
                    <div className={"grid grid-cols-3 gap-x-3 gap-y-6 small:grid-cols-2"}>
                      {cards.map((card) => picker
                        ? <PickCard card={card} key={card.id} picker={picker} />
                        : (
                          <GameCard
                            anime={card.anime?.title}
                            aside={<CardLadder cardId={card.id} level={card.level} prizes={prizes} rarity={card.rarity} />}
                            backgroundImage={card.config?.background_image}
                            event={card.event}
                            footer={!!card.packs?.length && <PackLinks packs={card.packs} onOpen={(pack) => openPack(pack, true)} />}
                            image={card.image}
                            key={card.id}
                            level={card.level}
                            missing={!card.is_owned}
                            name={card.name}
                            rarity={card.rarity}
                            tag={card.tag_name ?? undefined}
                          />
                        ))}
                    </div>

                    {hasMoreCards && <LoadMore page={cardPage} onLoad={() => fetchCards(cardPage + 1, true)} />}
                  </>
                )}
          </>
        )}

        {/* ── Packs tab ── */}
        {tab === "packs" && (
          <>
            {/* ── Pack detail view ── */}
            {selectedPack
              ? (
                <PackDetail key={selectedPack.id} pack={selectedPack} prizes={prizes} rarity={packRarity} onBack={handlePackDetailBack} />
              )
              : (
                <>
                  {/* Pack search */}
                  <div className={"sticky top-[calc(5.75rem+var(--safe-top))] z-20 flex items-center gap-2"}>
                    <GlassSearch placeholder={"Packs"} value={packSearch} onChange={setPackSearch} />

                    <CollectionSortMenu changed={packShow !== "all"} event={packEvent} series={{ value: series, onChange: handleSeriesChange }} onEventChange={handlePackEventChange}>
                      <OptionGroup label={"Show"} options={PACK_SHOWS} value={packShow} onChange={setPackShow} />
                    </CollectionSortMenu>
                  </div>

                  {!packsLoading && packTotal > 0 && (
                    <p className={COUNT_LINE}>{`${series ? `Series ${series.letter} · ` : ""}${packTotal} ${packTotal === 1 ? "pack" : "packs"}`}</p>
                  )}

                  {/* Pack grid */}
                  {packsLoading
                    ? (
                      <div className={"flex flex-col items-center justify-center py-16"}>
                        <GameLoader />
                        <p className={"mt-2 text-[0.8125rem]/4.5 text-stone-400"}>Loading packs...</p>
                      </div>
                    )
                    : packs.length === 0
                      ? (
                        <div className={"flex flex-col items-center justify-center py-16"}>
                          <p className={"text-[0.9375rem]/5 text-stone-400"}>No packs found.</p>
                        </div>
                      )
                      : (
                        <>
                          <div className={"grid grid-cols-2 gap-3"}>
                            {packs.map((pack) => (
                              <PackTray key={pack.id} pack={pack} onClick={() => openPack(pack, false)} />
                            ))}
                          </div>

                          {hasMorePacks && <LoadMore page={packPage} onLoad={() => fetchPacks(packPage + 1, true)} />}
                        </>
                      )}
                </>
              )}
          </>
        )}
      </div>
    </div>
  )
}

function PickCard({ card, picker }: { card: CardPayload, picker: CardPicker }) {
  const isPicked = picker.picked.includes(card.id)

  return (
    <button
      aria-label={`${card.name}, ${card.anime?.title}`}
      aria-pressed={isPicked}
      className={cn("relative block w-full rounded-lg text-left transition-[scale,opacity] duration-150 active:scale-95", isPicked && "scale-95", picker.isFull && !isPicked && "opacity-45")}
      disabled={picker.isFull && !isPicked}
      type={"button"}
      onClick={() => picker.onPick(card)}
    >
      <span className={"pointer-events-none block"}>
        <GameCard noModal noParticles static anime={card.anime?.title} backgroundImage={card.config?.background_image} event={card.event} image={card.image} level={card.level} name={card.name} rarity={card.rarity} tag={card.tag_name ?? undefined} />
      </span>

      {isPicked && (
        <span aria-hidden className={"absolute -inset-1 flex items-center justify-center rounded-xl border-3 border-amber-300 bg-stone-950/45"}>
          <span className={"flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-stone-950"}>
            <Check className={"h-5 w-5"} strokeWidth={3} />
          </span>
        </span>
      )}
    </button>
  )
}

interface PackLinksProps {
  packs:  CardPackPayload[]
  onOpen: (pack: CardPackPayload) => void
}

function PackLinks({ packs, onOpen }: PackLinksProps) {
  return (
    // One row that swipes when it is longer than the screen. The margins keep a short one in the middle.
    <div className={"pointer-events-auto flex gap-2 overflow-x-auto overscroll-contain px-4 [scrollbar-width:none]"}>
      {packs.map((pack) => (
        <button
          className={"glass-island flex h-11 max-w-64 shrink-0 items-center first:ml-auto last:mr-auto gap-2 pl-3 pr-4 text-stone-50 transition-[scale] duration-200 active:scale-95"}
          key={pack.id}
          type={"button"}
          onClick={() => onOpen(pack)}
        >
          <GameIcon name={"packs"} size={22} />
          <span className={"min-w-0 truncate text-[0.9375rem]/5 font-medium"}>{pack.name}</span>
        </button>
      ))}
    </div>
  )
}
