"use client"

import { RewardAmount } from "@/components/game/profile/amounts"
import { Picture } from "@/components/game/profile/art"
import type { ChallengePayload } from "@/lib/api/db/api.challenge"
import { Private } from "@/lib/const/const.url"
import { cosmeticFrom } from "@/lib/cosmetics"
import { didOf, isStep, putOn } from "@/lib/challenge"
import { updateMe } from "@/lib/me"
import { motion } from "framer-motion"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

const SHOWN_MS = 6000

/** Drops in under the header when challenges are done. One can be put on right away, more lead to the list. */
export function UnlockBanner({ earned, onDone }: { earned: ChallengePayload[], onDone: () => void }) {
  const router = useRouter()
  const [ first ] = earned
  const isOne = earned.length === 1
  const prize = isOne ? cosmeticFrom(first.code) : undefined
  const canWear = isOne && !isStep(first)
  const kind = isStep(first) ? "Pack step" : first.group === "Frames" ? "New frame" : prize ? `New title and ${prize.kind}` : "New title"

  useEffect(() => {
    const id = setTimeout(onDone, SHOWN_MS)

    return () => clearTimeout(id)
  }, [ onDone ])

  function use() {
    if (canWear) void updateMe(putOn(first))
    else router.push(`${Private.Profile}?view=challenges`)

    onDone()
  }

  return (
    <motion.div
      animate={{ y: 0, opacity: 1, scale: 1 }}
      className={"glass-panel pointer-events-auto flex items-center gap-3 p-3 pl-4"}
      exit={{ y: -24, opacity: 0, scale: 0.96 }}
      initial={{ y: -40, opacity: 0, scale: 0.94 }}
      role={"status"}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
    >
      {prize?.kind === "picture"
        ? <Picture className={"h-12 w-12 shrink-0"} picture={{ code: prize.code, image: null }} />
        : <Image alt={""} draggable={false} height={40} src={isOne ? first.icon : "/nav/star.svg"} width={40} />}

      <span className={"min-w-0 flex-1"}>
        {isOne && <span className={"block text-[0.8125rem]/4.5 font-medium text-amber-300"}>{kind}</span>}
        <span className={"block text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{isOne ? first.label : `${earned.length} challenges done`}</span>
        <span className={"mt-0.5 block text-[0.8125rem]/4.5 text-stone-300"}>{isOne ? didOf(first) : `${didOf(first)}, and ${earned.length - 1} more`}</span>
        <RewardAmount className={"mt-1 text-stone-200"} coin={earned.reduce((sum, item) => sum + item.coin, 0)} tickets={earned.reduce((sum, item) => sum + item.echo_ticket, 0)} />
      </span>

      <button className={"glass-island h-11 shrink-0 px-5 text-[0.9375rem]/5 font-semibold text-stone-50 transition-[scale] active:scale-95"} type={"button"} onClick={use}>{canWear ? "Use" : "See"}</button>
    </motion.div>
  )
}
