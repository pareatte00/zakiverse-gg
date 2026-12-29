import { cn } from "@/lib/utils"

/** How many things wait behind a button. Shows nothing for 0. */
export function RedCount({ count, className }: { count: number, className?: string }) {
  if (count === 0) return null

  return <span className={cn("absolute flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.6875rem] font-bold tabular-nums text-white", className)}>{count > 99 ? "99+" : count}</span>
}
