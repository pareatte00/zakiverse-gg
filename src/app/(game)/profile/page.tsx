import { ProfileScreen } from "@/components/game/profile/profile-screen"
import { Suspense } from "react"

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  )
}
