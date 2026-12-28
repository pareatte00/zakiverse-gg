"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { findCookie } from "@/lib/hook/cookie"
import { headers } from "next/headers"

/** Puts something that broke in a player's browser in our own log, or nobody would ever know. */
export async function reportClientError(where: string, message: string) {
  if (!await findCookie(Cookie.accessToken)) return

  const clean = (text: string, length: number) => String(text).replace(/\s+/g, " ").slice(0, length)

  console.error("[client]", clean(where, 40), clean(message, 600), "|", clean((await headers()).get("user-agent") ?? "", 200))
}
