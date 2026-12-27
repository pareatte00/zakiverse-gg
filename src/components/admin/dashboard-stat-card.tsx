import { Card } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import type { LucideIcon } from "lucide-react"

interface DashboardStatCardProps {
  icon:     LucideIcon
  label:    string
  value:    string | number
  loading?: boolean
}

export function DashboardStatCard({ icon: Icon, label, value, loading = false }: DashboardStatCardProps) {
  return (
    <Card className={"transition-colors hover:bg-accent/50"}>
      <Item>
        <ItemMedia className={"size-10 text-primary"} variant={"icon"}>
          <Icon className={"size-5"} />
        </ItemMedia>

        <ItemContent className={"gap-0"}>
          <ItemDescription className={"text-xs"}>{label}</ItemDescription>

          {loading
            ? <Skeleton className={"mt-1 h-7 w-12"} />
            : <ItemTitle className={"text-2xl font-bold"}>{value}</ItemTitle>}
        </ItemContent>
      </Item>
    </Card>
  )
}
