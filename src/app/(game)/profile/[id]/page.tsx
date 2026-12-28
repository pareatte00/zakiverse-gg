import { ProfileScreen } from "@/components/game/profile/profile-screen"
import { Suspense } from "react"

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <Suspense>
      <ProfileScreen id={id} key={id} />
    </Suspense>
  )
}
