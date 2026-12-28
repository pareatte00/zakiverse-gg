"use client"

import { GameButton } from "@/components/game/game-button"
import { GameIcon } from "@/components/game/game-icon"
import { PushSwitch } from "@/components/game/push-switch"
import { useUser } from "@/components/provider/UserProvider"
import { clearSession } from "@/lib/auth/session"
import { Private, Public } from "@/lib/const/const.url"
import { turnPushOff } from "@/lib/push"
import Link from "next/link"
import { useRouter } from "next/navigation"

/** Under the player's own profile: notifications, the way to the admin side, and signing out. */
export function ProfileSettings() {
  const router = useRouter()
  const { user } = useUser()

  async function handleLogout() {
    // This phone may belong to somebody else next.
    await turnPushOff().catch(() => null)
    await clearSession()
    router.replace(Public.Login)
  }

  return (
    <section aria-label={"Settings"} className={"space-y-3 px-4 pb-4 pt-8"}>
      <PushSwitch />

      {user?.role === "super_admin" && (
        <GameButton asChild className={"w-full"} variant={"default"}>
          <Link href={Private.Admin}>
            <GameIcon name={"admin"} size={22} />
            Admin Dashboard
          </Link>
        </GameButton>
      )}

      <GameButton className={"w-full"} variant={"danger"} onClick={handleLogout}>
        <GameIcon name={"logout"} size={22} />
        Logout
      </GameButton>
    </section>
  )
}
