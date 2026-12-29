"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { GameIcon } from "@/components/game/game-icon"
import { RewardAmount } from "@/components/game/profile/amounts"
import { Cover, Picture } from "@/components/game/profile/art"
import { Avatar } from "@/components/game/profile/avatar"
import type { ChallengePayload } from "@/lib/api/db/api.challenge"
import type { ProfilePayload } from "@/lib/api/db/api.profile"
import { isCombine } from "@/lib/challenge"
import { cosmeticFrom } from "@/lib/cosmetics"
import { cn } from "@/lib/utils"
import { ChevronRight } from "lucide-react"
import Image from "next/image"

/** What a challenge looks like: the art it gives, or its icon. */
function Look({ challenge, player }: { challenge: ChallengePayload, player: ProfilePayload }) {
  const prize = cosmeticFrom(challenge.code)

  if (isCombine(challenge) && !challenge.is_earned) return <GameIcon name={challenge.gives ?? "star"} size={36} />
  if (!prize) return <Image alt={""} className={"h-9 w-9"} draggable={false} height={36} src={challenge.icon} width={36} />
  if (prize.kind === "frame") return <Avatar player={{ ...player, frame: prize.code }} size={42} />
  if (prize.kind === "picture") return <Picture className={"h-11 w-11"} picture={{ code: prize.code, image: null }} />

  return (
    <span className={"block h-11 w-11 overflow-hidden rounded-xl"}>
      <Cover cover={{ code: prize.code, image: null }} />
    </span>
  )
}

interface ChallengeRowProps {
  challenge: ChallengePayload
  /** Whose challenge it is. */
  player:    ProfilePayload
  isWorn:    boolean
  /** Lights up for a moment. */
  isFound:   boolean
  claiming:  boolean
  /** Leave both out to only show it, for the challenges of somebody else. */
  onClaim?:  () => void
  onWear?:   () => void
  /** Goes to where it is done, for one that is solved with cards. */
  onSolve?:  () => void
}

export function ChallengeRow({ challenge, player, isWorn, isFound, claiming, onClaim, onWear, onSolve }: ChallengeRowProps) {
  const { code, label, how, progress, goal, coin, echo_ticket: tickets, is_earned: isEarned, is_claimed: isClaimed } = challenge
  const prize = cosmeticFrom(code)
  /** What a set gives is only shown once it is solved. */
  const isSecret = isCombine(challenge) && !isEarned
  const canSolve = isSecret && !!onSolve
  const canClaim = isEarned && !isClaimed && !!onClaim

  return (
    <li className={cn("flex scroll-mt-44 items-center rounded-2xl border bg-white/6 transition-colors duration-700", isFound && "bg-amber-300/25", isWorn ? "border-amber-300" : "border-transparent")} id={`challenge-${code}`}>
      <button aria-pressed={onWear && isWorn} className={"flex min-h-17 min-w-0 flex-1 items-center gap-3 px-3.5 py-3 text-left"} disabled={!canSolve && (!isEarned || !onWear)} type={"button"} onClick={canSolve ? onSolve : onWear}>
        <span className={cn("flex w-11 shrink-0 justify-center", !isEarned && "opacity-55 grayscale")}>
          <Look challenge={challenge} player={player} />
        </span>

        <span className={"min-w-0 flex-1"}>
          <span className={cn("block text-[1.0625rem]/5.5 font-semibold", isEarned ? "text-stone-50" : "text-stone-300")}>{label}</span>
          <span className={"mt-0.5 block text-[0.8125rem]/4.5 text-stone-400"}>{how}</span>
          {isSecret && challenge.gives && <span className={"mt-1 block text-[0.8125rem]/4.5 font-medium text-stone-300"}>{`Also gives a ${challenge.gives}`}</span>}
          {prize && !isSecret && <span className={cn("mt-1 block text-[0.8125rem]/4.5 font-medium", isEarned ? "text-amber-300" : "text-stone-300")}>{`Also gives the ${prize.name} ${prize.kind}`}</span>}

          {(!isEarned || canClaim) && !isSecret && (
            <span className={"mt-1.5 flex flex-wrap items-center justify-between gap-x-3"}>
              <RewardAmount className={"text-stone-200"} coin={coin} tickets={tickets} />

              {/* Above the bar and not beside it, so a long number never makes the bar shorter. */}
              {!isEarned && (
                <span className={"ml-auto text-[0.9375rem]/5 font-semibold tabular-nums text-stone-300"}>
                  {progress.toLocaleString("en-US")}
                  <span className={"font-medium text-stone-400"}>{` / ${goal.toLocaleString("en-US")}`}</span>
                </span>
              )}
            </span>
          )}

          {!isEarned && goal > 1 && (
            <span className={"mt-2 block h-1.5 overflow-hidden rounded-full bg-black/40"}>
              <span className={"block h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500"} style={{ width: `${progress / goal * 100}%` }} />
            </span>
          )}
        </span>

        {canSolve && <ChevronRight aria-hidden className={"h-5 w-5 shrink-0 text-stone-400"} />}
        {isEarned && !canClaim && <GameIcon label={"Done"} name={"check"} size={24} />}
      </button>

      {canClaim && <ClaimButton aria-label={`Claim ${label}`} claiming={claiming} className={"mr-3.5"} onClick={onClaim}>Claim</ClaimButton>}
    </li>
  )
}
