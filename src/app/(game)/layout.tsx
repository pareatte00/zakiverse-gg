"use client"

import { GameBackdrop } from "@/components/game/game-backdrop"
import { GameHeader } from "@/components/game/game-header"
import { GameNavbar } from "@/components/game/game-navbar"
import { UserProvider } from "@/components/provider/UserProvider"

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={"flex min-h-screen justify-center bg-stone-950"}>
      {/* Phone-sized container */}
      <div className={"relative isolate flex w-full max-w-[480px] flex-col bg-stone-900 shadow-[0_0_80px_rgba(0,0,0,0.8)]"}>
        <GameBackdrop />

        <UserProvider>
          <GameHeader />

          {/* Content scrolls under both floating bars */}
          <main className={"flex-1 overflow-y-auto overflow-x-hidden pb-28 pt-20"}>
            {children}
          </main>

          <GameNavbar />
        </UserProvider>
      </div>
    </div>
  )
}
