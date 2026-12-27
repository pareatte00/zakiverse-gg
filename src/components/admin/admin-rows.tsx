/* eslint-disable @next/next/no-img-element */
import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

export function AdminRows({ children }: { children: ReactNode }) {
  return (
    <Card className={"overflow-hidden"}>
      <ItemGroup className={"divide-y"}>{children}</ItemGroup>
    </Card>
  )
}

interface AdminRowProps {
  href:   string
  title:  ReactNode
  note?:  ReactNode
  badge?: ReactNode
  image?: string | null
  /** Shown before the title when there is no image. */
  mark?:  ReactNode
}

export function AdminRow({ href, title, note, badge, image, mark }: AdminRowProps) {
  return (
    <div role={"listitem"}>
      <Item asChild className={"flex-nowrap rounded-none"} size={"sm"}>
        <Link href={href}>
          {image
            ? (
              <ItemMedia className={"h-14 w-10"} variant={"image"}>
                <img alt={""} loading={"lazy"} src={image} />
              </ItemMedia>
            )
            : mark}

          <ItemContent className={"min-w-0 gap-0.5"}>
            <ItemTitle className={"block w-full truncate"}>{title}</ItemTitle>
            {note && <ItemDescription className={"line-clamp-1 text-xs"}>{note}</ItemDescription>}
          </ItemContent>

          <ItemActions>
            {badge}
            <ChevronRight className={"size-4 text-muted-foreground"} />
          </ItemActions>
        </Link>
      </Item>
    </div>
  )
}
