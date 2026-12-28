"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { useUser } from "@/components/provider/UserProvider"
import { useQuiet } from "@/lib/hook/use-quiet"
import { updateMe } from "@/lib/me"
import * as Dialog from "@radix-ui/react-dialog"
import Image from "next/image"
import { type FormEvent, useState } from "react"

const NAME_MIN = 3
const NAME_MAX = 20

/** Asks a new player for their name. Friends find each other by it, so it cannot be skipped. */
export function NamePrompt() {
  const { user, setName: setUserName } = useUser()
  const [ name, setName ] = useState("")
  const [ isSaving, setIsSaving ] = useState(false)
  const [ error, setError ] = useState<string | null>(null)
  const isOpen = user !== null && !user.is_name_chosen

  useQuiet(isOpen)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (isSaving) return

    setIsSaving(true)

    const problem = await updateMe({ username: name.trim() })

    setIsSaving(false)
    setError(problem)
    if (!problem) setUserName(name.trim())
  }

  return (
    <Dialog.Root open={isOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className={"fixed inset-0 z-[90] bg-black/75 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"} />

        <Dialog.Content aria-describedby={undefined} className={"glass-panel fixed left-1/2 top-[30%] z-[91] w-[calc(100%-2rem)] max-w-88 -translate-x-1/2 -translate-y-1/3 p-5 text-center outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0"}>
          <Image alt={""} className={"mx-auto"} draggable={false} height={56} src={"/logo.svg"} width={56} />
          <Dialog.Title className={"mt-4 text-xl font-semibold text-stone-50"}>What is your name?</Dialog.Title>

          <form className={"mt-4"} onSubmit={save}>
            <input autoFocus aria-label={"Your name"} autoComplete={"off"} className={"h-12 w-full rounded-full border border-white/20 bg-white/8 px-4 text-center text-[1.0625rem]/5.5 text-stone-50 focus:border-white/45 focus:outline-none"} maxLength={NAME_MAX} type={"text"} value={name} onChange={(e) => setName(e.target.value)} />
            <p className={error ? "mt-2 text-[0.9375rem]/5 text-red-300" : "mt-2 text-[0.8125rem]/4.5 text-stone-300"} role={error ? "alert" : undefined}>{error ?? "3 to 20 letters or numbers. Friends find you by it."}</p>
            <ClaimButton claiming={isSaving} className={"mt-4 h-12 w-full text-[1.0625rem]/5.5"} disabled={name.trim().length < NAME_MIN} type={"submit"}>Continue</ClaimButton>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
