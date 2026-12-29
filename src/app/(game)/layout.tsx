"use client"

import { preloadEventArt } from "@/components/game/event-effect"
import { GameBackdrop } from "@/components/game/game-backdrop"
import { GameHeader } from "@/components/game/game-header"
import { GameNavbar } from "@/components/game/game-navbar"
import { NamePrompt } from "@/components/game/name-prompt"
import { BannerProvider } from "@/components/provider/BannerProvider"
import { ChallengeProvider } from "@/components/provider/ChallengeProvider"
import { EchoProvider } from "@/components/provider/EchoProvider"
import { InboxProvider } from "@/components/provider/InboxProvider"
import { UserProvider } from "@/components/provider/UserProvider"
import { MotionConfig } from "framer-motion"
import { Suspense, useEffect } from "react"

export default function GameLayout({ children }: { children: React.ReactNode }) {
  useEffect(preloadEventArt, [])

  return (
    <div className={"game-shell flex min-h-dvh justify-center bg-stone-950"}>
      {/* Phone-sized container */}
      <div className={"relative isolate flex w-full max-w-[480px] flex-col bg-stone-900 shadow-[0_0_80px_rgba(0,0,0,0.8)]"}>
        <GameBackdrop />

        <MotionConfig reducedMotion={"user"}>
          <UserProvider>
            <EchoProvider>
              <BannerProvider>
                <ChallengeProvider>
                  <InboxProvider>
                    <Suspense>
                      <GameHeader />
                    </Suspense>

                    {/* Content scrolls under both floating bars. Clip, not hidden: hidden would stop sticky bars inside */}
                    <main className={"flex-1 overflow-x-clip pb-[calc(10rem+var(--safe-bottom))] pt-[calc(5rem+var(--safe-top))]"}>
                      {children}
                    </main>

                    <Suspense>
                      <GameNavbar />
                    </Suspense>

                    <NamePrompt />
                  </InboxProvider>
                </ChallengeProvider>
              </BannerProvider>
            </EchoProvider>
          </UserProvider>
        </MotionConfig>
      </div>
    </div>
  )
}
