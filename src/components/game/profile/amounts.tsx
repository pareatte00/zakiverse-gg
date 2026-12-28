import { shortNumber } from "@/lib/short-number"
import { cn } from "@/lib/utils"
import Image from "next/image"

const Amount = ({ count, label, src }: { count: number, label: string, src: string }) => (
  <span className={"flex items-center gap-1"}>
    <Image alt={label} className={"h-[1.35em] w-[1.35em]"} draggable={false} height={20} src={src} width={20} />
    {shortNumber(count)}
  </span>
)

export const CoinAmount = ({ count }: { count: number }) => <Amount count={count} label={"Coins"} src={"/coin.svg"} />

export const TicketAmount = ({ count }: { count: number }) => <Amount count={count} label={"Echo tickets"} src={"/nav/ticket.svg"} />

interface RewardAmountProps { coin: number, tickets: number, className?: string }

/** Coins and Echo tickets side by side. */
export const RewardAmount = ({ coin, tickets, className }: RewardAmountProps) => (
  <span className={cn("flex items-center gap-2.5 text-[0.8125rem]/4.5 font-semibold tabular-nums", className)}>
    {coin > 0 && <CoinAmount count={coin} />}
    {tickets > 0 && <TicketAmount count={tickets} />}
  </span>
)
