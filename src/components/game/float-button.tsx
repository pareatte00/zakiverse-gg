import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import Image from "next/image"
import type { ComponentPropsWithRef, ReactNode } from "react"

interface FloatButtonProps extends ComponentPropsWithRef<"button"> {
  label:    string
  /** There is something to take, so it hops. */
  isReady:  boolean
  /** A picture and a number over it. */
  badge?:   { icon: string, text: string, isGold?: boolean }
  children: ReactNode
}

/** A big icon that floats above the bottom bar and opens a sheet. */
export function FloatButton({ label, isReady, badge, children, ...props }: FloatButtonProps) {
  return (
    <button
      aria-label={label}
      className={"pointer-events-auto relative h-16 w-16 shrink-0 small:h-14 small:w-14 transition-[scale] duration-150 active:scale-90"}
      type={"button"}
      {...props}
    >
      <motion.span
        animate={isReady ? { y: [ 0, -4, 0, -1.5, 0 ] } : { y: 0 }}
        className={"absolute inset-0 flex items-center justify-center"}
        transition={isReady ? { duration: 0.8, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" } : { duration: 0.2 }}
      >
        {children}
      </motion.span>

      {badge && (
        <motion.span
          animate={{ scale: 1, y: 0 }}
          className={"absolute inset-x-0 -top-5 flex justify-center"}
          initial={{ scale: 0, y: 12 }}
          transition={{ type: "spring", stiffness: 480, damping: 18 }}
        >
          <span
            className={cn(
              "relative flex h-6 items-center gap-1 rounded-full bg-gradient-to-b pl-1 pr-2 text-[0.8125rem]/4.5 font-bold tabular-nums shadow-[0_3px_10px_-2px_rgb(0_0_0/0.6)]",
              badge.isGold ? "from-amber-200 to-amber-400 text-stone-950" : "from-stone-600 to-stone-700 text-stone-50",
            )}
          >
            <Image alt={""} className={"h-4.5 w-4.5 max-w-none"} draggable={false} height={18} src={badge.icon} width={18} />
            {badge.text}
            <span aria-hidden className={cn("absolute -bottom-0.75 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 rounded-[2px]", badge.isGold ? "bg-amber-400" : "bg-stone-700")} />
          </span>
        </motion.span>
      )}
    </button>
  )
}
