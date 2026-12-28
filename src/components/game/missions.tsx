"use client"

import { GameIcon } from "@/components/game/game-icon"
import { ClaimButton } from "@/components/game/claim-button"
import { DailyCheckIn, useCheckIn } from "@/components/game/daily-check-in"
import { FloatButton } from "@/components/game/float-button"
import { MissionGems } from "@/components/game/mission-gems"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useEchoes } from "@/components/provider/EchoProvider"
import { useUser } from "@/components/provider/UserProvider"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { missionClaim, type MissionCode, missionFindAll, type MissionListPayload } from "@/lib/api/db/api.mission"
import { timeLeft } from "@/lib/time-left"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"

const LOOK: Record<MissionCode, { icon: string, label: string }> = {
  login:     { icon: "/nav/login.svg", label: "Log in" },
  open_1:    { icon: "/nav/packs.svg", label: "Open 1 pack" },
  open_2:    { icon: "/nav/packs.svg", label: "Open 2 packs" },
  echo_pick: { icon: "/nav/echo.svg", label: "Play 1 Echo Pick" },
  all:       { icon: "/nav/pack-event.svg", label: "Finish all four" },
}

export function Missions() {
  const { coin, setCoin } = useUser()
  const { list: echoes } = useEchoes()
  const { unlock } = useChallenges()
  const checkIn = useCheckIn()
  const [ list, setList ] = useState<MissionListPayload | null>(null)
  const [ claiming, setClaiming ] = useState<MissionCode | "every" | null>(null)
  const [ failed, setFailed ] = useState(false)
  const [ , setTick ] = useState(0)
  const tickets = echoes?.tickets
  const load = useCallback(async () => {
    const { response } = await missionFindAll()

    if (response?.payload) setList(response.payload)
  }, [])
  const claimingRef = useRef(false)

  // Opening packs changes the coins and an Echo Pick uses up a ticket, so either may finish a mission.
  // A claim changes the coins too, but looks again by itself once it is done.
  useEffect(() => {
    if (!claimingRef.current) void load()
  }, [ load, coin, tickets ])

  const resetsAt = list?.resets_at

  useEffect(() => {
    if (!resetsAt) return

    const id = setInterval(() => {
      if (new Date(resetsAt).getTime() <= Date.now()) void load()
      else setTick((tick) => tick + 1)
    }, 30_000)

    return () => clearInterval(id)
  }, [ load, resetsAt ])

  if (!list) return null

  // The API may know a mission this build does not.
  const missions = list.missions.filter((mission) => LOOK[mission.code])
  const ready = missions.filter((mission) => !mission.is_claimed && mission.progress >= mission.goal)
  const claimed = missions.filter((mission) => mission.is_claimed).length
  // The bonus for finishing the others has no gem of its own.
  const daily = missions.filter((mission) => mission.code !== "all")
  const done = daily.filter((mission) => mission.progress >= mission.goal).length
  const isReady = ready.length > 0 || checkIn.canClaim
  const isDone = claimed === missions.length
  const readyCoins = ready.reduce((sum, mission) => sum + mission.reward, checkIn.today?.amount ?? 0)

  async function claim(codes: MissionCode[], button: MissionCode | "every") {
    if (claiming) return

    claimingRef.current = true
    setClaiming(button)
    setFailed(false)

    if (button === "every" && checkIn.canClaim) await checkIn.claim()

    for (const code of codes) {
      const { response } = await missionClaim(code)

      if (response?.payload) setCoin(response.payload.balance.coin)
      else setFailed(true)
    }

    if (codes.length >= 4) unlock("claim_all")

    await load()
    claimingRef.current = false
    setClaiming(null)
  }

  return (
    <Drawer
      onOpenChange={(isOpen) => {
        setFailed(false)
        if (isOpen) void load()
      }}
    >
      <DrawerTrigger asChild>
        <FloatButton
          badge={isReady ? { icon: "/coin.svg", text: `+${readyCoins}`, isGold: true } : undefined}
          isReady={isReady}
          label={`Missions, ${isReady ? `${readyCoins} coins to claim` : isDone ? "all claimed" : `${done} of ${daily.length} done`}`}
        >
          <MissionGems allDone={!isReady && isDone} className={cn("h-15.5 w-15.5 small:h-13.5 small:w-13.5", isReady ? "drop-shadow-[0_0_10px_rgb(251_180_36/0.75)]" : "drop-shadow-[0_3px_6px_rgb(0_0_0/0.55)]")} lit={done} />
        </FloatButton>
      </DrawerTrigger>

      <DrawerContent className={"glass-panel mx-auto max-h-[85dvh] max-w-[480px] rounded-b-none border-b-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"}>
        <div className={"flex items-baseline justify-between px-1 pb-2 pt-4"}>
          <DrawerTitle className={"text-lg font-semibold text-stone-50"}>Missions</DrawerTitle>

          <DrawerDescription aria-live={"polite"} className={cn("text-[0.8125rem]/4.5 font-medium tabular-nums", failed ? "text-red-300" : "text-stone-300")}>
            {failed ? "Could not claim. Try again." : `Resets in ${timeLeft(list.resets_at)}`}
          </DrawerDescription>
        </div>

        <ul className={"flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain [scrollbar-width:none]"}>
          <li className={"contents"}>
            <DailyCheckIn checkIn={checkIn} isLocked={!!claiming} />
          </li>

          {missions.map((mission) => {
            const look = LOOK[mission.code]
            const canClaim = ready.includes(mission)

            return (
              <li className={cn("flex h-16 shrink-0 items-center gap-3 rounded-2xl bg-white/5 px-3", mission.is_claimed && "opacity-60")} key={mission.code}>
                <Image alt={""} className={"h-9 w-9"} draggable={false} height={36} src={look.icon} width={36} />

                <div className={"min-w-0 flex-1"}>
                  <p className={"truncate text-[0.9375rem]/5 font-medium text-stone-100"}>{look.label}</p>

                  <p className={"mt-0.5 flex items-center gap-1 text-[0.8125rem]/4.5 font-semibold tabular-nums text-amber-200"}>
                    <Image alt={"Coins"} className={"h-3.5 w-3.5"} height={14} src={"/coin.svg"} width={14} />
                    {mission.reward}
                  </p>
                </div>

                {mission.is_claimed
                  ? (
                    <GameIcon className={"mr-1"} label={"Claimed"} name={"check"} size={28} />
                  )
                  : canClaim
                    ? (
                      <ClaimButton
                        aria-label={`Claim ${look.label}`}
                        claiming={claiming === mission.code}
                        disabled={!!claiming}
                        onClick={() => claim([ mission.code ], mission.code)}
                      >
                        Claim
                      </ClaimButton>
                    )
                    : <span className={"mr-1 text-[0.9375rem]/5 font-semibold tabular-nums text-stone-300"}>{mission.progress}/{mission.goal}</span>}
              </li>
            )
          })}
        </ul>

        <ClaimButton
          claiming={claiming === "every"}
          className={"mt-4 h-12 w-full text-base"}
          disabled={!isReady || !!claiming || checkIn.claiming}
          onClick={() => claim(ready.map((mission) => mission.code), "every")}
        >
          {isReady
            ? (
              <span className={"flex items-center gap-2"}>
                Claim all
                <span className={"flex items-center gap-1.5 tabular-nums"}>
                  <Image alt={"Coins"} className={"h-5.5 w-5.5"} draggable={false} height={22} src={"/coin.svg"} width={22} />
                  {readyCoins}
                </span>
              </span>
            )
            : isDone ? "All claimed" : "Nothing to claim yet"}
        </ClaimButton>
      </DrawerContent>
    </Drawer>
  )
}
