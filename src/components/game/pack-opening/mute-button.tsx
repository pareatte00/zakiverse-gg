import { GameIcon } from "@/components/game/game-icon"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useGameSound } from "@/lib/hook/use-game-sound"

/** In the top right corner of everything that opens a pack. */
export function MuteButton() {
  const { muted, toggleMute } = useGameSound()
  const { countTo } = useChallenges()

  return (
    <button
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
      className={"glass-island absolute right-[max(1rem,calc(50%-14rem))] top-[calc(1rem+var(--safe-top))] z-10 flex h-11 w-11 items-center justify-center transition-[scale] active:scale-95"}
      type={"button"}
      onClick={(e) => {
        e.stopPropagation()
        toggleMute()
        countTo("sound_check", 10)
      }}
    >
      <GameIcon name={muted ? "mute" : "sound"} size={24} />
    </button>
  )
}
