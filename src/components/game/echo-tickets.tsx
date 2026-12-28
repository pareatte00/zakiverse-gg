import { cn } from "@/lib/utils"
import Image from "next/image"

export function EchoTickets({ count, max, className }: { count: number, max: number, className?: string }) {
  return (
    <span
      aria-label={`${count} of ${max} Echo tickets`}
      className={cn("flex items-center gap-1 text-[0.9375rem]/5 font-semibold tabular-nums", count > 0 ? "text-stone-50" : "text-stone-400", className)}
      role={"img"}
    >
      <Image alt={""} className={cn("h-6 w-6", count === 0 && "opacity-50 grayscale")} draggable={false} height={24} src={"/nav/ticket.svg"} width={24} />

      <span>
        {count}
        <span className={"text-stone-400"}>/{max}</span>
      </span>
    </span>
  )
}
