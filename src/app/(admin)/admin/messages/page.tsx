"use client"

import { formatDateTime } from "@/components/admin/admin-detail"
import { AdminListBody, RowsSkeleton } from "@/components/admin/admin-list"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminRows } from "@/components/admin/admin-rows"
import { Badge } from "@/components/ui/badge"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { inboxFindAllSent, type SentMessagePayload } from "@/lib/api/db/api.inbox"
import { useAdminList } from "@/lib/hook/use-admin-data"

const count = (amount: number, noun: string) => `${amount.toLocaleString("en-US")} ${noun}${amount === 1 ? "" : "s"}`

function MessageRow({ message }: { message: SentMessagePayload }) {
  const gift = [
    message.coin > 0 && count(message.coin, "coin"),
    message.echo_ticket > 0 && count(message.echo_ticket, "Echo ticket"),
  ].filter(Boolean).join(" and ")
  const facts = [
    `To ${message.username ?? "everybody"}`,
    formatDateTime(message.created_at),
    `Read by ${message.read_count.toLocaleString("en-US")}`,
    gift && `Claimed by ${message.claim_count.toLocaleString("en-US")}`,
    gift && message.expires_at && `Claim until ${formatDateTime(message.expires_at)}`,
  ].filter(Boolean)

  return (
    <div role={"listitem"}>
      <Item className={"rounded-none"} size={"sm"}>
        <ItemContent className={"min-w-0 gap-1"}>
          <ItemTitle className={"flex w-full flex-wrap items-center gap-2"}>
            {message.title}
            <Badge variant={"secondary"}>{gift || (message.pack_ids.length > 0 ? "Automatic" : "News")}</Badge>
          </ItemTitle>

          {message.body && <p className={"whitespace-pre-line break-words text-sm"}>{message.body}</p>}
          <ItemDescription className={"line-clamp-none text-xs"}>{facts.join(", ")}</ItemDescription>
        </ItemContent>
      </Item>
    </div>
  )
}

export default function MessagesPage() {
  const list = useAdminList(inboxFindAllSent)

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader description={"News and gifts in the inbox of players, and the automatic ones about new packs."} title={"Sent messages"} />

      <AdminListBody list={list} noun={"message"} skeleton={<RowsSkeleton />}>
        <AdminRows>{list.items.map((message) => <MessageRow key={message.id} message={message} />)}</AdminRows>
      </AdminListBody>
    </div>
  )
}
