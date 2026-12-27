import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

interface AdminPageHeaderProps {
  title:        string
  description?: ReactNode
  actions?:     ReactNode
  back?:        { href: string, label: string }
}

export function AdminPageHeader({ title, description, actions, back }: AdminPageHeaderProps) {
  return (
    <div>
      {back && (
        <Button asChild className={"-ml-3 mb-2 text-muted-foreground"} size={"sm"} variant={"ghost"}>
          <Link href={back.href}>
            <ArrowLeft />
            {back.label}
          </Link>
        </Button>
      )}

      <div className={"flex flex-wrap items-center justify-between gap-3"}>
        <div className={"min-w-0"}>
          <h1 className={"break-words text-2xl font-bold"}>{title}</h1>

          {description && (
            <div className={"mt-1 text-sm text-muted-foreground"}>{description}</div>
          )}
        </div>

        {actions && (
          <div className={"flex items-center gap-2"}>
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
