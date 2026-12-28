import { shortNumber } from "@/lib/short-number"
import { cn } from "@/lib/utils"
import Image from "next/image"

interface PackPriceProps {
  coins:      number
  /** Shown in red when the player cannot pay it. */
  short?:     boolean
  className?: string
}

export function PackPrice({ coins, short = false, className }: PackPriceProps) {
  return (
    <span className={cn("flex items-center justify-center gap-1.5 text-[0.9375rem]/5 font-semibold tabular-nums", short ? "text-red-300" : "text-stone-100", className)}>
      <Image alt={"Coins"} className={"h-4.5 w-4.5"} draggable={false} height={18} src={"/coin.svg"} width={18} />
      {shortNumber(coins)}
    </span>
  )
}
