/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react"

export const cosmeticArt = (name: string) => `/cosmetics/${name}.svg`

/** A picture in a drawn frame. The art is a square whose hole fits the picture, and it sticks out a little. */
export function Framed({ frame, size, children }: { frame: string, size: number, children: ReactNode }) {
  return (
    <span className={"relative block shrink-0"} style={{ width: size, height: size }}>
      <span className={"absolute inset-[5%]"}>{children}</span>
      <img alt={""} className={"absolute -inset-[13%] h-[126%] w-[126%] max-w-none drop-shadow-[0_4px_8px_rgb(0_0_0/0.5)]"} draggable={false} src={cosmeticArt(frame)} />
    </span>
  )
}
