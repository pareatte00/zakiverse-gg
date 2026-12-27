import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import { cn } from "@/lib/utils"

export function EventBadge({ event }: { event: CardEvent }) {
  // The API may know an event this build does not.
  const config = EVENTS[event] as (typeof EVENTS)[CardEvent] | undefined

  return (
    <span className={cn("shrink-0 rounded-full border border-zinc-600 px-2 py-0.5 text-xs", config?.badge)}>
      {config?.label ?? event}
    </span>
  )
}
