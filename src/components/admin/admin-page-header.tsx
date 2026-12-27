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
        <Link className={"mb-3 inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-300"} href={back.href}>
          <ArrowLeft className={"h-4 w-4"} />
          {back.label}
        </Link>
      )}

      <div className={"flex flex-wrap items-center justify-between gap-3"}>
        <div className={"min-w-0"}>
          <h1 className={"break-words text-2xl font-bold text-zinc-100"}>{title}</h1>

          {description && (
            <div className={"mt-1 text-sm text-zinc-500"}>{description}</div>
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
