import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"
import type { ButtonHTMLAttributes } from "react"

interface ClaimButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  claiming: boolean
}

/** The gold pill that takes a reward. */
export function ClaimButton({ claiming, className, children, disabled, ...props }: ClaimButtonProps) {
  return (
    <button
      aria-busy={claiming}
      className={cn(
        "relative flex h-9 after:absolute after:-inset-1 after:rounded-full shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-4 text-[0.9375rem]/5 font-semibold text-stone-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_4px_14px_-4px_rgb(245_158_11/0.7)] transition-[scale,opacity] duration-150 active:scale-95 disabled:pointer-events-none",
        disabled && !claiming && "opacity-40",
        className,
      )}
      disabled={disabled || claiming}
      type={"button"}
      {...props}
    >
      {claiming && <Loader2 className={"absolute h-4 w-4 animate-spin"} />}
      <span className={cn(claiming && "opacity-0")}>{children}</span>
    </button>
  )
}
