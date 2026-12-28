"use client"

import { ClaimButton } from "@/components/game/claim-button"
import type { OnEdit } from "@/components/game/profile/edit-page"
import type { ProfilePayload } from "@/lib/api/db/api.profile"
import { useUser } from "@/components/provider/UserProvider"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { BIO_MAX, biosOf } from "@/lib/silly"
import { type FormEvent, useEffect, useRef, useState } from "react"

const TYPING_MS = 800
const NAME_MAX = 20

/** The name is saved with its button, since it may be taken. The bio saves itself. */
export function NameAndBio({ profile, onChange }: { profile: ProfilePayload, onChange: OnEdit }) {
  const { setName: setUserName } = useUser()
  const { unlock } = useChallenges()
  const [ name, setName ] = useState(profile.username)
  const [ bio, setBio ] = useState(profile.bio)
  const [ isSaving, setIsSaving ] = useState(false)
  const [ error, setError ] = useState<string | null>(null)
  const latest = useRef({ bio, saved: profile.bio, first: profile.bio, name: profile.username, onChange, unlock })

  useEffect(() => {
    Object.assign(latest.current, { bio, name: profile.username, onChange, unlock })
  })

  useEffect(() => {
    if (bio === latest.current.saved) return

    const id = setTimeout(() => {
      latest.current.saved = bio
      void latest.current.onChange({ bio })
    }, TYPING_MS)

    return () => clearTimeout(id)
  }, [ bio ])

  // Looked at when leaving, since every bio starts with one letter.
  useEffect(() => () => {
    const { bio: text, saved, first, name: owner, onChange: save, unlock: tell } = latest.current

    if (text !== saved) void save({ bio: text })
    if (text !== first) biosOf(text, owner).forEach(tell)

    latest.current.saved = text
    latest.current.first = text
  }, [])

  async function saveName(e: FormEvent) {
    e.preventDefault()
    setIsSaving(true)

    const problem = await onChange({ username: name.trim() })

    setIsSaving(false)
    setError(problem)
    if (!problem) setUserName(name.trim())
  }

  return (
    <>
      <form onSubmit={saveName}>
        <label className={"block"}>
          <span className={"mb-2 block text-[0.9375rem]/5 font-semibold text-stone-100"}>Name</span>
          <input autoComplete={"off"} className={"h-12 w-full rounded-full border border-white/14 bg-white/8 px-4 text-[1.0625rem]/5.5 text-stone-50 focus:border-white/35 focus:outline-none"} maxLength={NAME_MAX} type={"text"} value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        {error && <p className={"mt-2 text-[0.9375rem]/5 text-red-300"} role={"alert"}>{error}</p>}
        {name.trim() !== profile.username && <ClaimButton claiming={isSaving} className={"mt-3 h-11 w-full"} disabled={name.trim().length < 3} type={"submit"}>Save name</ClaimButton>}
      </form>

      <label className={"mt-3 block"}>
        <span className={"mb-2 block text-[0.9375rem]/5 font-semibold text-stone-100"}>Bio</span>
        <textarea className={"block h-32 w-full resize-none rounded-3xl border border-white/14 bg-white/8 p-4 text-[1.0625rem]/6 text-stone-50 placeholder:text-stone-400 focus:border-white/35 focus:outline-none"} maxLength={BIO_MAX} placeholder={"Say something"} value={bio} onChange={(e) => setBio(e.target.value)} />
        <span className={"mt-1 block text-right text-[0.8125rem]/4.5 tabular-nums text-stone-400"}>{`${bio.length}/${BIO_MAX}`}</span>
      </label>
    </>
  )
}
