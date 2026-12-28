import { EchoPicks } from "@/components/game/echo-picks"
import { Missions } from "@/components/game/missions"
import { PackShelf } from "@/components/game/pack-shelf"

export default function HomePage() {
  return (
    <>
      <PackShelf />

      {/* In the corners under the pack */}
      <div className={"pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-3 pb-[max(0.75rem,var(--safe-bottom))]"}>
        <div className={"mb-18 flex px-1 small:mb-16"}>
          <EchoPicks />
          <span className={"flex-1"} />
          <Missions />
        </div>
      </div>
    </>
  )
}
