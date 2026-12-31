import { GameLoader } from "@/components/game/game-loader"
import { SidePanel } from "@/components/game/side-panel"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { packFindAll } from "@/lib/api/db/api.pack"
import Image from "next/image"
import { useEffect, useState } from "react"

interface SeriesPanelProps {
  series:       string
  poolId:       string | null
  /** The packs of the series that can be opened now. */
  openIds:      string[]
  /** It changes its packs every day. */
  isDaily:      boolean
  open:         boolean
  onOpenChange: (open: boolean) => void
}

/** Every pack of a series, the ones that can be opened now first. It never says which ones come next. */
export function SeriesPanel({ series, poolId, openIds, isDaily, open, onOpenChange }: SeriesPanelProps) {
  const [ all, setAll ] = useState<PackPayload[] | null>(null)

  useEffect(() => {
    if (open) void packFindAll({ page: 1, page_size: 100 }).then(({ response }) => response?.payload && setAll(response.payload))
  }, [ open ])

  const packs = all?.filter((pack) => pack.pool_id === poolId) ?? []
  const isOpen = (pack: PackPayload) => openIds.includes(pack.id)
  const groups = [
    { title: "Open now", packs: packs.filter(isOpen) },
    { title: "Another day", packs: packs.filter((pack) => !isOpen(pack)) },
  ].filter((group) => group.packs.length > 0)

  return (
    <SidePanel description={"Every pack in this series"} open={open} side={"left"} title={`Series ${series}`} onOpenChange={onOpenChange}>
      {!all && (
        <div className={"flex justify-center py-10"}>
          <GameLoader size={36} />
        </div>
      )}

      {isDaily && groups.length > 1 && <p className={"-mt-1 text-[0.9375rem]/5 text-stone-300"}>{`${openIds.length} of these ${packs.length} packs are open each day, picked at random.`}</p>}

      {groups.map((group) => (
        <section className={"mt-5 first:mt-0"} key={group.title}>
          <h3 className={"mb-2 text-[0.9375rem]/5 font-semibold text-stone-50"}>{group.title}</h3>

          <ul className={"divide-y divide-white/8 rounded-2xl bg-white/6 px-3"}>
            {group.packs.map((pack) => (
              <li className={"flex items-center gap-3 py-2"} key={pack.id}>
                <Image unoptimized alt={""} className={"h-14 w-10 shrink-0 rounded-lg object-cover"} draggable={false} height={56} src={pack.image} width={40} />
                <span className={"min-w-0 flex-1 text-[0.9375rem]/5 font-semibold text-stone-50"}>{pack.name}</span>
                <span aria-label={`${pack.owned_cards ?? 0} of ${pack.total_cards} cards`} className={"shrink-0 text-[0.8125rem]/4.5 font-medium tabular-nums text-stone-300"}>{pack.owned_cards ?? 0}/{pack.total_cards}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </SidePanel>
  )
}
