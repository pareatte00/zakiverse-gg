import { GameCard } from "@/components/game/game-card"
import type { EchoCardPayload } from "@/lib/api/db/api.echo"

/** A card of an echo with everything the collection shows on it. */
export function EchoCard({ card, still = true }: { card: EchoCardPayload, still?: boolean }) {
  return (
    <GameCard
      noModal
      noParticles
      anime={card.anime.title}
      backgroundImage={card.config?.background_image}
      event={card.event}
      image={card.image}
      name={card.name}
      rarity={card.rarity}
      static={still}
      tag={card.tag_name}
    />
  )
}
