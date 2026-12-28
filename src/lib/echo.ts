import type { EchoPayload } from "@/lib/api/db/api.echo"
import { RARITIES } from "@/lib/const/const.rarity"

/** Whose pack it is, as a heading. */
export function echoTitle(echo: EchoPayload) {
  return echo.username === null ? "Daily pack" : `${echo.username}'s pack`
}

/** The card that made the pack worth sharing. */
export function echoHit(echo: EchoPayload) {
  return echo.cards.reduce((best, card) => RARITIES.indexOf(card.rarity) > RARITIES.indexOf(best.rarity) ? card : best)
}

export const ECHO_PER_ROW = 3

/** All cards of an echo, the best ones first. */
export function echoCards(echo: EchoPayload) {
  return [ ...echo.cards ].sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity))
}

/** The top row takes what does not fill a whole one, so five cards are two above three. */
export function echoTopRow(total: number) {
  return total % ECHO_PER_ROW || ECHO_PER_ROW
}
