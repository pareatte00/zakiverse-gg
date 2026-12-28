import type { InboxMessagePayload } from "@/lib/api/db/api.inbox"

export const isGift = (message: InboxMessagePayload) => message.coin > 0 || message.echo_ticket > 0

export const canClaim = (message: InboxMessagePayload) => isGift(message) && !message.is_claimed && (!message.expires_at || Date.parse(message.expires_at) > Date.now())

/** All packs that are new to the player at once, or the last ones that opened when none are. */
export function newPacksOf(messages: InboxMessagePayload[]) {
  const opened = messages.filter((message) => message.packs.length > 0)
  const fresh = opened.filter((message) => !message.is_read)
  const packs = (fresh.length > 0 ? fresh : opened.slice(0, 1)).flatMap((message) => message.packs)

  return { packs: [ ...new Map(packs.map((pack) => [ pack.id, pack ])).values() ], isRead: fresh.length === 0 }
}
