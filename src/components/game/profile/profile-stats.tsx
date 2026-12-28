/* eslint-disable @next/next/no-img-element */
import type { CountPayload, ProfilePayload } from "@/lib/api/db/api.profile"
import type { Rarity } from "@/components/game/game-card"
import { RARITIES, RARITY_COLORS } from "@/lib/const/const.rarity"

const RARITY_HEX: Record<Rarity, string> = { common: "#a8a29e", rare: "#60a5fa", epic: "#c084fc", legendary: "#fbbf24", prismatic: "#67e8f9" }
const LEFT = { left: "25.5cqw", top: "24.5cqw" }
const RIGHT = { left: "74.5cqw", top: "24.5cqw" }
const MIDDLE = { left: "50cqw", top: "49.5cqw" }
const Total = ({ total }: { total: number }) => <span className={"text-stone-300"}>{`/${total}`}</span>

interface DiamondProps {
  label:   string
  icon:    string
  count:   CountPayload
  color:   string
  spot:    { left: string, top: string }
  /** Rewards that wait to be claimed. */
  alert?:  number
  onClick: () => void
}

const Diamond = ({ label, icon, count: { have, total }, color, spot, alert = 0, onClick }: DiamondProps) => (
  <button
    aria-label={`${label}, ${have} of ${total}${alert ? `, ${alert} to claim` : ""}`}
    className={"absolute h-[33.5cqw] w-[33.5cqw] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-3xl border border-white/25 text-stone-50 shadow-[inset_0_2px_0_rgb(255_255_255/0.25),0_14px_26px_-10px_#000] transition-[scale] duration-200 active:scale-[0.97]"}
    style={{ ...spot, background: `linear-gradient(90deg, ${color}, ${color}88)` }}
    type={"button"}
    onClick={onClick}
  >
    <span className={"absolute inset-0 flex -rotate-45 flex-col items-center justify-center"}>
      <span className={"relative w-[10.5cqw] small:w-[8.5cqw]"}>
        <img alt={""} className={"w-full"} draggable={false} src={icon} />
        {alert > 0 && <span className={"absolute bottom-[55%] left-[65%] flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 text-[0.8125rem] font-bold tabular-nums text-white"}>{alert}</span>}
      </span>

      <span className={"mt-1 text-[0.8125rem]/4.5 font-semibold"}>{label}</span>

      <span className={"text-lg/5.5 font-bold tabular-nums"}>
        {have}
        <Total total={total} />
      </span>
    </span>
  </button>
)

interface RarityDiamondProps {
  rarity:  Rarity
  count:   CountPayload
  onClick: () => void
}

/** Fills from the bottom with the part the player has. */
function RarityDiamond({ rarity, count: { have, total }, onClick }: RarityDiamondProps) {
  const { name, icon } = RARITY_COLORS[rarity]
  const color = RARITY_HEX[rarity]

  return (
    <button
      aria-label={`${name} cards, ${have} of ${total}`}
      className={"flex min-w-0 flex-col items-center text-[0.8125rem]/4.5 font-semibold text-stone-50 transition-[scale] duration-200 active:scale-95"}
      type={"button"}
      onClick={onClick}
    >
      <span className={"relative flex h-[18cqw] w-[18cqw] items-center justify-center"}>
        <span className={"absolute h-[12.4cqw] w-[12.4cqw] rotate-45 rounded-xl border"} style={{ borderColor: `${color}99`, background: `linear-gradient(315deg, ${color}88 ${total ? have / total * 100 : 0}%, rgb(0 0 0 / 0.35) 0)` }} />
        <img alt={""} className={"relative w-[7.5cqw]"} draggable={false} src={icon} />
      </span>

      <span className={"mt-1"} style={{ color }}>{name}</span>

      <span className={"tabular-nums"}>
        {have}
        <Total total={total} />
      </span>
    </button>
  )
}

interface ProfileStatsProps {
  profile:      ProfilePayload
  /** Rewards that wait, 0 for the profile of somebody else. */
  claimable:    number
  onCards:      () => void
  onChallenges: () => void
  onCosmetics:  () => void
  /** Opens the cards of one rarity. */
  onRarity:     (rarity: Rarity) => void
}

/** Challenges, cards and cosmetics of a player as diamonds that fit together like the logo, with the cards by rarity below. */
export function ProfileStats({ profile, claimable, onCards, onCosmetics, onRarity, onChallenges }: ProfileStatsProps) {
  const { cards, challenges, pictures, covers, frames, titles } = profile.counts
  const worn = [ pictures, covers, frames, titles ]
  const cosmetics = { have: worn.reduce((sum, item) => sum + item.have, 0), total: worn.reduce((sum, item) => sum + item.total, 0) }

  return (
    <section aria-label={"Collected"} className={"px-4 pt-3 [container-type:inline-size]"}>
      <div className={"relative"} style={{ height: "74cqw" }}>
        <Diamond alert={claimable} color={"#92400e"} count={challenges} icon={"/nav/star.svg"} label={"Challenges"} spot={LEFT} onClick={onChallenges} />
        <Diamond color={"#6b21a8"} count={cosmetics} icon={"/nav/palette.svg"} label={"Cosmetics"} spot={RIGHT} onClick={onCosmetics} />
        <Diamond color={"#1e4e8c"} count={cards} icon={"/nav/cards.svg"} label={"Cards"} spot={MIDDLE} onClick={onCards} />
      </div>

      <div className={"mt-4 grid grid-cols-5"}>
        {RARITIES.map((rarity) => <RarityDiamond count={profile.rarities[rarity]} key={rarity} rarity={rarity} onClick={() => onRarity(rarity)} />)}
      </div>
    </section>
  )
}
