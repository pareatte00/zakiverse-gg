import { cn } from "@/lib/utils"
import Image from "next/image"

/** The logo turning around while something loads. */
export function GameLoader({ size = 32, className }: { size?: number, className?: string }) {
  return (
    <span className={cn("block w-fit", className)} role={"status"}>
      <Image alt={"Loading"} className={"game-loader"} draggable={false} height={size} src={"/logo.svg"} style={{ width: size, height: size }} width={size} />
    </span>
  )
}
