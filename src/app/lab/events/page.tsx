import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { notFound } from "next/navigation"

const MAL = "https://cdn.myanimelist.net/images/characters/"
const SAMPLES: { anime: string, event: CardEvent, image: string, name: string, rarity: Rarity }[] = [
  { event: "new_year", name: "Satoru Gojo", anime: "Jujutsu Kaisen", image: MAL + "15/422168.jpg", rarity: "prismatic" },
  { event: "chinese_new_year", name: "Maomao", anime: "The Apothecary Diaries", image: MAL + "16/371204.jpg", rarity: "legendary" },
  { event: "valentine", name: "Zero Two", anime: "Darling in the Franxx", image: MAL + "14/559013.jpg", rarity: "prismatic" },
  { event: "songkran", name: "Monkey D. Luffy", anime: "One Piece", image: MAL + "9/310307.jpg", rarity: "prismatic" },
  { event: "halloween", name: "Alucard", anime: "Hellsing", image: MAL + "15/74607.jpg", rarity: "epic" },
  { event: "loy_krathong", name: "Frieren", anime: "Frieren", image: MAL + "7/525105.jpg", rarity: "prismatic" },
  { event: "christmas", name: "Rem", anime: "Re:Zero", image: MAL + "9/311327.jpg", rarity: "rare" },
]

/** Opens without signing in, so it only exists in development. */
export default function EventLabPage() {
  if (process.env.NODE_ENV === "production") notFound()

  return (
    <div className={"fixed inset-0 overflow-x-hidden overflow-y-auto bg-zinc-950 p-8"}>
      <h1 className={"text-2xl font-bold text-white"}>Event card lab</h1>
      <p className={"mt-1 text-sm text-zinc-500"}>Nothing here is saved or shown to players.</p>

      <div className={"mt-10 grid mx-auto max-w-6xl grid-cols-2 gap-x-14 gap-y-16 lg:grid-cols-4"}>
        {SAMPLES.map((sample) => (
          <div key={sample.event}>
            <GameCard {...sample} tag={EVENTS[sample.event].label} />
            <p className={"mt-9 text-center text-sm text-zinc-300"}>{EVENTS[sample.event].label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
