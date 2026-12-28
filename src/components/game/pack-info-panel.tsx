import { GameLoader } from "@/components/game/game-loader"
import { GameIcon } from "@/components/game/game-icon"
import { CardRow } from "@/components/game/card-row"
import { EventMark, SidePanel } from "@/components/game/side-panel"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"
import { cn } from "@/lib/utils"
import Image from "next/image"

const BEST_FIRST = [ ...RARITIES ].reverse()
const percent = (rate: number) => rate > 0 && rate < 0.01 ? "<0.01%" : `${Number(rate.toFixed(2))}%`

interface PackInfoPanelProps {
  /** Stays set while the panel slides out, so it does not go empty. */
  pack:         PackPayload | null
  open:         boolean
  loading:      boolean
  onOpenChange: (open: boolean) => void
}

/** What can come out of a pack, and how likely each card is. */
export function PackInfoPanel({ pack, open, loading, onOpenChange }: PackInfoPanelProps) {
  if (!pack) return null

  const rates = pack.config?.rarity_rates ?? {}
  const groups = BEST_FIRST.filter((rarity) => rarity in rates).map((rarity) => {
    const cards = pack.cards?.filter((card) => card.rarity === rarity) ?? []

    return { rarity, look: RARITY_COLORS[rarity], cards, weight: cards.reduce((sum, card) => sum + card.weight, 0) }
  })

  return (
    <SidePanel description={"Drop rates and cards of the pack"} open={open} side={"left"} title={pack.name} onOpenChange={onOpenChange}>
      {pack.description && <p className={"-mt-1 mb-3 text-[0.9375rem]/5 leading-relaxed text-stone-300"}>{pack.description}</p>}

      <p className={"mb-2 flex items-center gap-3 rounded-2xl bg-white/6 py-2.5 pl-3 pr-4"}>
        <Image alt={""} className={"h-8 w-8"} draggable={false} height={32} src={"/nav/card.svg"} width={32} />
        <span className={"text-[0.9375rem]/5 font-semibold text-stone-50"}>Cards</span>
        <span className={"ml-auto text-xl font-semibold tabular-nums text-stone-50"}>{pack.total_cards}</span>
      </p>

      {/* The chance of each rarity. A tap goes to its cards. */}
      <div className={"flex rounded-2xl bg-white/6 p-1.5"}>
        {groups.map(({ rarity, look }) => (
          <button
            aria-label={`${look.name}, ${percent(rates[rarity])}. Show cards`}
            className={"flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 transition-colors hover:bg-white/8 active:bg-white/12"}
            key={rarity}
            type={"button"}
            onClick={() => document.getElementById(`pack-info-${rarity}`)?.scrollIntoView({ behavior: "smooth" })}
          >
            <Image alt={""} className={"h-8 w-8"} draggable={false} height={32} src={look.icon} width={32} />
            <span className={"text-[0.9375rem]/5 font-semibold tabular-nums text-stone-50"}>{percent(rates[rarity])}</span>
          </button>
        ))}
      </div>

      {loading && !pack.cards && <GameLoader className={"mx-auto mt-10"} />}
      {!loading && !pack.cards && <p className={"py-8 text-center text-[0.9375rem]/5 text-stone-300"}>Could not load the cards. Close this and try again.</p>}

      {groups.filter((group) => group.cards.length > 0).map(({ rarity, look, cards, weight }) => (
        <section className={"scroll-mt-1 pt-5"} id={`pack-info-${rarity}`} key={rarity}>
          <h3 className={"mb-2 flex items-center gap-2 px-1 text-base font-semibold"}>
            <Image alt={""} className={"h-6 w-6"} draggable={false} height={24} src={look.icon} width={24} />
            <span className={look.text}>{look.name}</span>
            <span className={"ml-auto text-[0.9375rem]/5 font-medium tabular-nums text-stone-300"}>{cards.length}</span>
          </h3>

          <ul className={"space-y-2"}>
            {cards.map((card) => (
              <li key={card.id}>
                <CardRow
                  anime={card.anime?.title}
                  event={card.event}
                  image={card.image}
                  name={card.name}
                  rarity={rarity}
                  tag={card.tag_name}
                >
                  <div className={"min-w-0 flex-1"}>
                    <p className={"flex items-center gap-1.5"}>
                      <span className={"line-clamp-2 text-[0.9375rem]/5 font-semibold text-stone-50"}>{card.name}</span>
                      {card.event && <EventMark event={card.event} />}
                      {card.is_featured && <GameIcon label={"Featured"} name={"star"} size={18} />}
                    </p>

                    <p className={"mt-0.5 truncate text-[0.8125rem]/4.5 text-stone-300"}>{card.anime?.title}</p>
                  </div>

                  <span className={cn("shrink-0 text-[0.9375rem]/5 font-semibold tabular-nums", look.text)}>{percent(weight > 0 ? rates[rarity] * card.weight / weight : 0)}</span>
                </CardRow>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </SidePanel>
  )
}
