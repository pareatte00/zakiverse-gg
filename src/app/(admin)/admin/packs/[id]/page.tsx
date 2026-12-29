"use client"

import { AdminFields, AdminId, AdminLink, AdminPlaceholder, AdminSection } from "@/components/admin/admin-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CardGrid, type GridCard } from "@/components/admin/card-grid"
import { RecentChanges } from "@/components/admin/changes"
import type { Rarity } from "@/components/game/game-card"
import { PackCard } from "@/components/game/pack-card"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { packAdminFindOneById, type PackCardPayload } from "@/lib/api/db/api.pack"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"
import { Admin } from "@/lib/const/const.url"
import { useAdminItem } from "@/lib/hook/use-admin-data"
import { cn } from "@/lib/utils"
import { useParams } from "next/navigation"

const BACK = { href: Admin.Packs.List, label: "Packs" }

function toGridCard(card: PackCardPayload): GridCard {
  const featured = card.featured_rate === null ? "Featured" : `Featured ${card.featured_rate}%`

  return {
    id:     card.card_id,
    name:   card.name,
    image:  card.image,
    rarity: card.rarity as Rarity,
    anime:  card.anime.title,
    tag:    card.tag_name,
    event:  card.event,
    note:   `Weight ${card.weight}${card.is_featured ? `, ${featured}` : ""}`,
  }
}

export default function PackPage() {
  const { id } = useParams<{ id: string }>()
  const { state, item: pack } = useAdminItem(packAdminFindOneById, id)

  if (state !== "ready") return <AdminPlaceholder back={BACK} noun={"pack"} state={state} />

  const cards = pack.cards ?? []
  const groups = [ ...RARITIES ].reverse().map((rarity) => ({ rarity, cards: cards.filter((card) => card.rarity === rarity) }))

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader back={BACK} description={pack.description} title={pack.name} />

      <div className={"mt-6 grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]"}>
        <div className={"mx-auto w-full max-w-[220px]"}>
          <PackCard pack={pack} tiltEnabled={false} />
        </div>

        <div className={"min-w-0 space-y-6"}>
          <Card className={"overflow-hidden"}>
            <Table className={"max-sm:[&_td]:px-2.5 max-sm:[&_th]:px-2.5"}>
              <TableHeader>
                <TableRow>
                  <TableHead>Rarity</TableHead>
                  <TableHead className={"text-right"}>Chance</TableHead>
                  <TableHead className={"text-right"}>Cards</TableHead>
                  <TableHead className={"text-right"}>Guaranteed by</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {groups.map(({ rarity, cards: inRarity }) => {
                  const pity = pack.config.pity?.[rarity]

                  return (
                    <TableRow className={"tabular-nums"} key={rarity}>
                      <TableCell className={cn("py-2.5", RARITY_COLORS[rarity].text)}>{RARITY_COLORS[rarity].label}</TableCell>
                      <TableCell className={"py-2.5 text-right"}>{pack.config.rarity_rates[rarity] ?? 0}%</TableCell>
                      <TableCell className={"py-2.5 text-right"}>{inRarity.length}</TableCell>
                      <TableCell className={"py-2.5 text-right text-muted-foreground"}>{pity ? `${pity} cards` : "No"}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>

          <AdminFields
            fields={[
              [ "Code", pack.code ],
              [ "Cards per pull", pack.cards_per_pull ],
              [ "Title for every card", pack.event ? pack.name : pack.config.title || `${pack.name} Master` ],
              [
                "Pool",
                pack.pool_id
                  ? <AdminLink href={Admin.Pools.Detail(pack.pool_id)} key={"pool"} label={"Open its pool"} />
                  : "Not in a pool, so players cannot open it",
              ],
              [ "Image", <AdminLink href={pack.image} key={"image"} /> ],
              [ "Name image", pack.name_image ? <AdminLink href={pack.name_image} key={"name_image"} /> : "None" ],
              [ "ID", <AdminId id={pack.id} key={"id"} /> ],
            ]}
          />
        </div>
      </div>

      {cards.length === 0 && (
        <AdminSection title={"Cards"}>
          <p className={"text-sm text-muted-foreground"}>This pack has no cards yet.</p>
        </AdminSection>
      )}

      {groups.filter((group) => group.cards.length > 0).map((group) => (
        <AdminSection key={group.rarity} title={`${RARITY_COLORS[group.rarity].label} (${group.cards.length})`}>
          <CardGrid cards={group.cards.map(toGridCard)} />
        </AdminSection>
      ))}

      <RecentChanges id={pack.id} resource={"pack"} title={"History"} />
    </div>
  )
}
