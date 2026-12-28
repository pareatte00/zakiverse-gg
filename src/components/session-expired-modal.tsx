"use client"

import { GameIcon } from "@/components/game/game-icon"
import { GameButton } from "@/components/game/game-button"
import { Public } from "@/lib/const/const.url"
import Link from "next/link"
import { useEffect, useState } from "react"

export function SessionExpiredModal() {
  const [ open, setOpen ] = useState(false)

  useEffect(() => {
    function handleExpired() {
      setOpen(true)
    }

    window.addEventListener("zakiverse:session-expired", handleExpired)

    return () => window.removeEventListener("zakiverse:session-expired", handleExpired)
  }, [])

  if (!open) return null

  return (
    <div className={"fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm"}>
      <div className={"mx-4 w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center shadow-2xl"}>
        <GameIcon className={"mx-auto"} name={"shield"} size={60} />
        <h2 className={"mt-4 text-lg font-bold text-zinc-100"}>Session Expired</h2>

        <p className={"mt-2 text-sm text-zinc-400"}>
          Your session has expired. Please log in again to continue.
        </p>

        <GameButton asChild className={"mt-6 w-full"} variant={"amber"}>
          <Link href={Public.Login}>Sign in again</Link>
        </GameButton>
      </div>
    </div>
  )
}
