import { type ProfilePayload, profileUpdateMe, type UpdateProfileRequest } from "@/lib/api/db/api.profile"
import { getRemote, setRemote } from "@/lib/hook/use-remote"

export const ME = "profile:me"
const FAILED = "That did not save. Please try again."

let last = 0

/** Changes the profile of the player. look shows it before the API has answered. Returns what went wrong. */
export async function updateMe(change: UpdateProfileRequest, look?: Partial<ProfilePayload>): Promise<string | null> {
  const id = ++last
  const before = getRemote<ProfilePayload>(ME)

  if (before && look) setRemote(ME, { ...before, ...look })

  const answer = await profileUpdateMe(change).catch(() => null)
  const payload = answer?.response?.payload

  // Only the newest change decides what is shown.
  if (id === last) {
    if (payload) setRemote(ME, payload)
    else if (before) setRemote(ME, before)
  }

  return payload ? null : answer?.response?.error?.message ?? FAILED
}
