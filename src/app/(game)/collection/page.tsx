import { CombineScreen } from "@/components/game/combine-screen"
import { Suspense } from "react"

export default function CollectionPage() {
  return (
    <Suspense>
      <CombineScreen />
    </Suspense>
  )
}
