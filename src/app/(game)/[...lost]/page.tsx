"use client"

import { GameButton } from "@/components/game/game-button"
import { GameIcon } from "@/components/game/game-icon"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { Private } from "@/lib/const/const.url"
import Link from "next/link"
import { useEffect } from "react"

/** Every address that does not exist. */
export default function LostPage() {
  const { unlock } = useChallenges()

  useEffect(() => unlock("lost"), [ unlock ])

  return (
    <div className={"flex flex-col items-center px-4 py-24 text-center"}>
      <GameIcon name={"search"} size={72} />
      <h2 className={"mt-5 text-xl font-semibold text-stone-50"}>There is nothing here</h2>

      <GameButton asChild className={"mt-6"}>
        <Link href={Private.Home}>Back to the packs</Link>
      </GameButton>
    </div>
  )
}
