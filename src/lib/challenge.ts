import type { ChallengePayload } from "@/lib/api/db/api.challenge"
import type { UpdateProfileRequest } from "@/lib/api/db/api.profile"
import { cosmeticFrom, wearing } from "@/lib/cosmetics"

/** Frames come with a card, and have no title. */
export const isFrame = (challenge: Pick<ChallengePayload, "group">) => challenge.group === "Frames"

/** Coins on the way to a whole pack. There is nothing of it to wear. */
export const isStep = (challenge: Pick<ChallengePayload, "group">) => challenge.group === "Pack steps"

/** Solved by combining cards on the Collection page. */
export const isCombine = (challenge: Pick<ChallengePayload, "group">) => challenge.group === "Combine"

/** What to change on a profile to wear all that a challenge gives. */
export function putOn(challenge: Pick<ChallengePayload, "code" | "group">): UpdateProfileRequest {
  if (isFrame(challenge)) return { frame: challenge.code }

  const prize = cosmeticFrom(challenge.code)

  return { title: challenge.code, ...(prize && wearing(prize)) }
}

const PAST: Record<string, string> = {
  Be:      "Were",
  Change:  "Changed",
  Claim:   "Claimed",
  Combine: "Combined",
  Come:    "Came",
  Earn:    "Earned",
  Find:    "Found",
  Finish:  "Finished",
  Get:     "Got",
  Have:    "Had",
  Hold:    "Held",
  Join:    "Joined",
  Leave:   "Left",
  Look:    "Looked",
  Lose:    "Lost",
  Open:    "Opened",
  Own:     "Collected",
  Pick:    "Picked",
  Play:    "Played",
  Pull:    "Pulled",
  Raise:   "Raised",
  Reload:  "Reloaded",
  Say:     "Said",
  Scroll:  "Scrolled",
  Search:  "Searched",
  Show:    "Showed",
  Skip:    "Skipped",
  Spend:   "Spent",
  Stay:    "Stayed",
  Take:    "Took",
  Tap:     "Tapped",
  Tear:    "Tore",
  Turn:    "Turned",
  Use:     "Used",
  Visit:   "Visited",
  Wear:    "Wore",
  Write:   "Wrote",
  WRITE:   "WROTE",
}

/** What the player did for it: "Open 10 packs" becomes "Opened 10 packs". */
export function didOf({ how }: Pick<ChallengePayload, "how">) {
  return how
    .replace(/^Have (?=a friend|\d+ friends)/, "Made ")
    .replace(/^Be here/, "You were here")
    .replace(/^On Home, swipe/, "On Home, swiped")
    .replace(/^\w+/, (verb) => PAST[verb] ?? verb)
    .replace(/ and leave /, " and left ")
    .replace(/ and come /, " and came ")
    .replace(" clock turns ", " clock turned ")
    .replace(" cards are new", " cards were new")
}
