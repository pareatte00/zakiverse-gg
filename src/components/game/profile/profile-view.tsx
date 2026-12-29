"use client"

import { GameCard } from "@/components/game/game-card"
import { Cover } from "@/components/game/profile/art"
import { Avatar } from "@/components/game/profile/avatar"
import type { ProfilePayload } from "@/lib/api/db/api.profile"
import Image from "next/image"
import type { ReactNode } from "react"

interface ProfileViewProps {
  profile:  ProfilePayload
  /** Edit on my own page, the friend button on others. */
  action:   ReactNode
  /** A tap on my own picture. */
  onPoke?:  () => void
  children: ReactNode
}

/** Who a player is, and under it what they collected. */
export function ProfileView({ profile, action, onPoke, children }: ProfileViewProps) {
  const { username, title, bio, cover, showcase_cards: showcase, showcase_spots: spots } = profile

  return (
    // The cover starts at the very top, behind the header.
    <div className={"-mt-[calc(5rem+var(--safe-top))]"}>
      <div className={"relative h-60 overflow-hidden"} style={{ maskImage: "linear-gradient(#000 45%, transparent)" }}>
        <Cover moving cover={cover} />
      </div>

      <div className={"relative -mt-24 flex flex-col items-center px-4 text-center"}>
        {onPoke
          ? (
            <button aria-label={"Your picture"} className={"rounded-full transition-[scale] duration-100 active:scale-92"} type={"button"} onClick={onPoke}>
              <Avatar player={profile} size={112} />
            </button>
          )
          : <Avatar player={profile} size={112} />}

        <h2 className={"mt-3 text-2xl font-semibold text-stone-50 wrap-anywhere"}>{username}</h2>

        {title && (
          <span className={"mt-2 flex min-h-8 items-center gap-2 rounded-full border border-white/14 bg-white/8 py-1 pl-2 pr-3.5 text-[0.9375rem]/5 font-medium text-stone-100"}>
            <Image alt={""} draggable={false} height={20} src={title.icon} width={20} />
            {title.label}
          </span>
        )}

        {bio && <p className={"mt-2.5 text-[0.9375rem]/5 text-stone-300 wrap-anywhere"}>{bio}</p>}
      </div>

      <div className={"mt-4 flex justify-center px-4"}>{action}</div>

      {showcase.length > 0 && (
        <section aria-label={"Favorite cards"} className={"mx-4 mb-2 mt-5 grid grid-cols-3 gap-3"}>
          {showcase.map((card, i) => (
            <div className={"min-w-0"} key={spots[i]} style={{ gridColumnStart: spots[i] + 1 }}>
              <GameCard noParticles anime={card.anime.title} backgroundImage={card.config?.background_image} event={card.event} image={card.image} level={card.level} name={card.name} rarity={card.rarity} tag={card.tag_name || undefined} />
            </div>
          ))}
        </section>
      )}

      {children}
    </div>
  )
}
