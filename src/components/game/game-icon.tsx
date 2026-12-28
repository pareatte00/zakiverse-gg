import { cn } from "@/lib/utils"
import Image from "next/image"

interface GameIconProps {
  /** A file in public/nav, drawn by design/icon-source. */
  name:       string
  /** In pixels. */
  size:       number
  /** Leave out when the text beside it says the same. */
  label?:     string
  className?: string
}

/** One of our own 3D icons. */
export function GameIcon({ name, size, label = "", className }: GameIconProps) {
  return <Image alt={label} className={cn("shrink-0", className)} draggable={false} height={size} src={`/nav/${name}.svg`} style={{ width: size, height: size }} width={size} />
}
