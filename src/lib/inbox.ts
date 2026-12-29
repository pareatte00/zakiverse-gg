import type { InboxMessagePayload } from "@/lib/api/db/api.inbox"

export const isGift = (message: InboxMessagePayload) => message.coin > 0 || message.echo_ticket > 0

export const canClaim = (message: InboxMessagePayload) => isGift(message) && !message.is_claimed && (!message.expires_at || Date.parse(message.expires_at) > Date.now())

const DAY_MS = 24 * 3_600_000
/** The day of the game begins at 8 PM in Thailand, which is 1 PM in UTC. */
const gameDay = (date: string) => Math.floor((Date.parse(date) - 13 * 3_600_000) / DAY_MS)

/** All packs that are new to the player, with the others that opened on the same day as the last ones. */
export function newPacksOf(messages: InboxMessagePayload[]) {
  const opened = messages.filter((message) => message.packs.length > 0)
  const today = opened.length > 0 ? gameDay(opened[0].created_at) : 0
  const packs = opened.filter((message) => !message.is_read || gameDay(message.created_at) === today).flatMap((message) => message.packs)
  const unique = [ ...new Map(packs.map((pack) => [ pack.id, pack ])).values() ]

  // The packs of an event come first.
  return { packs: unique.sort((a, b) => Number(!!b.event) - Number(!!a.event)), isRead: opened.every((message) => message.is_read) }
}
