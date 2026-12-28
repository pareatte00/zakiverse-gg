"use client"

import { GameIcon } from "@/components/game/game-icon"
import { ClaimButton } from "@/components/game/claim-button"
import { useEchoes } from "@/components/provider/EchoProvider"
import { checkInClaim, checkInGetPlans } from "@/lib/api/db/api.check-in"
import { useUser } from "@/components/provider/UserProvider"
import type { CheckInPlanPayload } from "@/lib/api/db/api.check-in"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import Image from "next/image"
import { useCallback, useEffect, useState } from "react"

/** The daily streak: where the player stands, and what today gives. */
export function useCheckIn() {
  const { setCoin } = useUser()
  const { reload: reloadEchoes } = useEchoes()
  const [ plan, setPlan ] = useState<CheckInPlanPayload | null>(null)
  const [ claiming, setClaiming ] = useState(false)
  const [ failed, setFailed ] = useState(false)
  const load = useCallback(async () => {
    const { response } = await checkInGetPlans()

    setPlan(response?.payload?.find((item) => item.type === "streak" && item.rewards.length > 0) ?? null)
  }, [])

  useEffect(() => void load(), [ load ])

  const nextClaimAt = plan?.status?.next_claim_at

  useEffect(() => {
    if (!nextClaimAt) return

    const id = setInterval(() => {
      if (new Date(nextClaimAt).getTime() <= Date.now()) void load()
    }, 30_000)

    return () => clearInterval(id)
  }, [ load, nextClaimAt ])

  const canClaim = !!plan?.status?.can_claim
  const streak = plan?.status?.streak ?? 0
  const days = [ ...plan?.status ? plan.rewards : [] ].sort((a, b) => (a.day ?? 0) - (b.day ?? 0))
  // A full round that can be claimed again is the first day of the next one.
  const done = canClaim && streak >= days.length ? 0 : streak

  async function claim() {
    if (!plan || claiming) return

    setClaiming(true)
    setFailed(false)

    const { response, status } = await checkInClaim(plan.id)

    if (status < 400 && response?.payload) {
      setPlan({ ...plan, status: response.payload.status })
      setCoin(response.payload.balance.coin)
      if (response.payload.reward.echo_ticket) void reloadEchoes()
    }
    else {
      setFailed(true)
      // Claimed on another device, perhaps: show where the player really stands.
      await load()
    }

    setClaiming(false)
  }

  return { canClaim, claim, claiming, days, done, failed, today: canClaim ? days[done] : undefined }
}

/** One round of the daily streak, on top of the missions. */
export function DailyCheckIn({ checkIn, isLocked }: { checkIn: ReturnType<typeof useCheckIn>, isLocked: boolean }) {
  const { canClaim, claim, claiming, days, done, failed } = checkIn

  if (days.length === 0) return null

  return (
    <section aria-label={"Daily rewards"} className={"shrink-0 rounded-2xl bg-white/5 p-3"}>
      <div aria-live={"polite"} className={"flex min-h-9 items-center justify-between gap-3"}>
        <h3 className={"text-[0.9375rem]/5 font-medium text-stone-100"}>Daily rewards</h3>
        {canClaim && <ClaimButton aria-label={"Claim daily reward"} claiming={claiming} disabled={isLocked} onClick={claim}>{failed ? "Try again" : "Claim"}</ClaimButton>}
      </div>

      <ol className={"mt-2 flex gap-1"}>
        {days.map((reward, i) => {
          const claimed = i < done
          const today = canClaim && i === done

          return (
            <li
              aria-label={`Day ${i + 1}, ${reward.amount} coins${reward.echo_ticket ? " and an Echo ticket" : ""}${claimed ? ", claimed" : today ? ", ready" : ""}`}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 text-stone-300",
                today ? "glass-island-thumb glass-island-thumb-gold text-amber-200" : "bg-white/5",
              )}
              key={reward.day ?? i}
            >
              <span className={"text-xs font-medium"}>D-{i + 1}</span>

              <span className={"relative flex h-6 w-6 items-center justify-center"}>
                {claimed
                  ? (
                    <motion.span
                      animate={{ scale: 1 }}
                      className={"block"}
                      initial={{ scale: 0 }}
                      transition={{ type: "spring", stiffness: 480, damping: 18 }}
                    >
                      <GameIcon name={"check"} size={24} />
                    </motion.span>
                  )
                  : <Image alt={""} className={"h-6 w-6"} draggable={false} height={24} src={"/coin.svg"} width={24} />}

                {!claimed && !!reward.echo_ticket && (
                  <Image alt={""} className={"absolute -bottom-1.5 -right-2.5 h-5 w-5 small:-bottom-1 small:-right-1 small:h-4 small:w-4"} draggable={false} height={20} src={"/nav/ticket.svg"} width={20} />
                )}
              </span>

              <span className={cn("text-xs font-semibold tabular-nums", claimed && "text-stone-400")}>{reward.amount}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
