import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export function EventBadge({ event }: { event: CardEvent }) {
  // The API may know an event this build does not.
  const config = EVENTS[event] as (typeof EVENTS)[CardEvent] | undefined

  return <Badge className={cn("shrink-0", config?.badge)} variant={"outline"}>{config?.label ?? event}</Badge>
}
