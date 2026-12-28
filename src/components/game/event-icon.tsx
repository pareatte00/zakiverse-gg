import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import Image from "next/image"

/** The 3D icon of an event, or of normal packs without one. */
export function EventIcon({ event, size }: { event?: CardEvent | null, size: number }) {
  return <Image alt={event ? EVENTS[event].label : ""} className={"shrink-0"} draggable={false} height={size} src={event ? `/event/${event}.svg` : "/nav/packs.svg"} style={{ width: size, height: size }} width={size} />
}
