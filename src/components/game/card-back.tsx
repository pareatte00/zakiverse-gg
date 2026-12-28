import Image from "next/image"

/** The side of a card that hides what it is. Fills its parent. Drawn by design/icon-source/backs.py. */
export function CardBack() {
  return <Image aria-hidden fill alt={""} draggable={false} loading={"eager"} src={"/card-back.svg"} />
}
