import { GameLoader } from "@/components/game/game-loader"
import { CardRow } from "@/components/game/card-row"
import type { Rarity } from "@/components/game/game-card"
import { LoadMore } from "@/components/game/load-more"
import { EventMark, SidePanel } from "@/components/game/side-panel"
import type { PityInfoPayload, PullHistoryPayload } from "@/lib/api/db/api.pack"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"
import { timeAgo } from "@/lib/time-ago"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import Image from "next/image"

const BAR: Record<Rarity, string> = {
  common:    "from-stone-300 to-stone-500",
  rare:      "from-sky-300 to-blue-500",
  epic:      "from-fuchsia-300 to-purple-500",
  legendary: "from-amber-200 to-amber-500",
  prismatic: "from-cyan-200 via-violet-300 to-pink-300",
}

interface PackStatsPanelProps {
  open:         boolean
  loading:      boolean
  pity:         PityInfoPayload[]
  history:      PullHistoryPayload[]
  page:         number
  hasMore:      boolean
  onLoadMore:   () => Promise<boolean>
  onOpenChange: (open: boolean) => void
}

/** How close the next guaranteed card is, and what the player pulled from the pack. */
export function PackStatsPanel({ open, loading, pity, history, page, hasMore, onLoadMore, onOpenChange }: PackStatsPanelProps) {
  const { unlock } = useChallenges()
  const goals = RARITIES.flatMap((rarity) => {
    const goal = pity.find((item) => item.rarity === rarity)

    return goal ? [ { ...goal, rarity } ] : []
  })

  return (
    <SidePanel description={"Pity progress and pull history"} open={open} side={"right"} title={"Pull stats"} onOpenChange={onOpenChange}>
      {loading
        ? <GameLoader className={"mx-auto mt-12"} />
        : (
          <>
            {goals.length > 0 && (
              <section className={"space-y-4 rounded-2xl bg-white/6 p-4"}>
                <h3 className={"text-[0.9375rem]/5 font-medium text-stone-300"}>Guaranteed card</h3>

                {goals.map(({ rarity, counter, threshold }) => (
                  <div className={"flex items-center gap-3"} key={rarity}>
                    <Image alt={""} className={"h-9 w-9 shrink-0"} draggable={false} height={36} src={RARITY_COLORS[rarity].icon} width={36} />

                    <div className={"min-w-0 flex-1"}>
                      <p className={"flex items-baseline justify-between text-[0.9375rem]/5 font-semibold"}>
                        <span className={RARITY_COLORS[rarity].text}>{RARITY_COLORS[rarity].name}</span>

                        <span className={"tabular-nums text-stone-50"}>
                          {counter}
                          <span className={"font-medium text-stone-400"}>{` / ${threshold}`}</span>
                        </span>
                      </p>

                      <div className={"mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/40"}>
                        <div className={cn("h-full rounded-full bg-gradient-to-r", BAR[rarity])} style={{ width: `${Math.min(100, counter / threshold * 100)}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            )}

            <h3 className={"mb-2 mt-5 px-1 text-[0.9375rem]/5 font-medium text-stone-300"}>Recent pulls</h3>

            {history.length === 0
              ? <p className={"py-8 text-center text-[0.9375rem]/5 text-stone-300"}>No pulls yet. Open this pack to start.</p>
              : (
                <ul className={"space-y-2"}>
                  {history.map((pull) => {
                    const rarity = RARITY_COLORS[pull.rarity as Rarity]

                    return (
                      <li key={pull.id}>
                        <CardRow
                          anime={pull.anime?.title}
                          event={pull.event}
                          image={pull.card_image}
                          name={pull.card_name}
                          rarity={pull.rarity as Rarity}
                          tag={pull.tag_name}
                        >
                          <div className={"min-w-0 flex-1"}>
                            <p className={"flex items-center gap-1.5"}>
                              <span className={"line-clamp-2 text-[0.9375rem]/5 font-semibold text-stone-50"}>{pull.card_name}</span>
                              {pull.event && <EventMark event={pull.event} />}
                            </p>

                            <p className={"mt-1 flex items-center gap-1.5 text-[0.8125rem]/4.5 text-stone-300"}>
                              {pull.is_new && <span className={"rounded-full bg-emerald-400 px-1.5 font-semibold leading-4 text-stone-950"}>New</span>}
                              {pull.is_pity && <span className={"rounded-full bg-amber-400 px-1.5 font-semibold leading-4 text-stone-950"}>Pity</span>}
                              {pull.is_featured && <span className={"rounded-full bg-violet-400 px-1.5 font-semibold leading-4 text-stone-950"}>Featured</span>}
                              <span>{timeAgo(pull.pulled_at)}</span>
                            </p>
                          </div>

                          {rarity && <Image alt={rarity.name} className={"h-7 w-7 shrink-0"} draggable={false} height={28} src={rarity.icon} width={28} />}
                        </CardRow>
                      </li>
                    )
                  })}
                </ul>
              )}

            {!hasMore && history.length > 0 && <motion.div className={"h-px"} onViewportEnter={() => unlock("history")} />}
            {hasMore && <LoadMore page={page} onLoad={onLoadMore} />}
          </>
        )}
    </SidePanel>
  )
}
