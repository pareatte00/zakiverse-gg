export type CosmeticKind = "frame" | "cover" | "picture"

/** Art of our own that only comes from a challenge. */
export interface Cosmetic {
  kind:       CosmeticKind
  code:       string
  name:       string
  /** The challenge that gives it. */
  from:       string
  background: string
  /** One icon for a frame or a picture, any number floating over a cover. */
  icons:      string[]
}

const nav = (name: string) => `/nav/${name}.svg`
const frame = (from: string, name: string, background: string, icon: string): Cosmetic => ({ kind: "frame", code: `own-frame-${from}`, name, from, background, icons: [ icon ] })
const cover = (from: string, name: string, background: string, ...icons: string[]): Cosmetic => ({ kind: "cover", code: `own-cover-${from}`, name, from, background, icons })
const picture = (from: string, name: string, light: string, dark: string, icon: string): Cosmetic => ({ kind: "picture", code: `own-picture-${from}`, name, from, background: `radial-gradient(circle at 50% 30%, ${light}, ${dark})`, icons: [ icon ] })

export const COSMETICS: Cosmetic[] = [
  frame("packs_100", "Foil", "conic-gradient(#f8fafc, #94a3b8, #f8fafc, #64748b, #f8fafc, #94a3b8, #f8fafc)", nav("packs")),
  frame("packs_1000", "Solid Gold", "conic-gradient(#fef3c7, #d97706, #fde68a, #b45309, #fef3c7, #d97706, #fef3c7)", nav("pack-normal")),
  frame("streak_30", "Tide", "conic-gradient(#a5f3fc, #0e7490, #67e8f9, #155e75, #a5f3fc)", nav("login")),
  frame("streak_100", "Unbroken", "conic-gradient(#fecaca, #b91c1c, #fb923c, #7f1d1d, #fecaca)", nav("shield")),
  frame("level_1", "Emerald", "conic-gradient(#bbf7d0, #047857, #6ee7b7, #065f46, #bbf7d0)", nav("stats")),
  frame("lucky", "Clover", "conic-gradient(#d9f99d, #4d7c0f, #fde047, #3f6212, #d9f99d)", nav("zenith")),
  frame("eternal_10", "Galaxy", "conic-gradient(#312e81, #c084fc, #1e1b4b, #22d3ee, #312e81, #f472b6, #312e81)", nav("eternal")),
  frame("finished_3", "Ribbon", "conic-gradient(#fbcfe8, #be185d, #f9a8d4, #9d174d, #fbcfe8)", nav("pack-event")),
  frame("cards_200", "Library", "conic-gradient(#e7e5e4, #78350f, #d6d3d1, #451a03, #e7e5e4)", nav("cards")),
  frame("echo_best", "Echo Ring", "repeating-conic-gradient(#22d3ee 0 12deg, #4c1d95 12deg 30deg)", nav("echo")),
  frame("titles_30", "Decorated", "repeating-conic-gradient(#fbbf24 0 15deg, #7c2d12 15deg 30deg)", nav("star")),
  frame("titles_60", "Crown Jewels", "conic-gradient(#fbbf24, #ef4444, #fbbf24, #3b82f6, #fbbf24, #10b981, #fbbf24, #a855f7, #fbbf24)", nav("star")),
  frame("pulled_1000", "Newsprint", "repeating-linear-gradient(0deg, #e7e5e4 0 3px, #44403c 3px 6px)", nav("card")),
  frame("rainbow", "Rainbow", "conic-gradient(#ef4444, #f97316, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)", nav("flux")),
  frame("flux_four", "Live Wire", "repeating-conic-gradient(#fef08a 0 4deg, #1d4ed8 4deg 20deg)", nav("flux")),
  frame("aura_three", "Smoke", "conic-gradient(#581c87, #e9d5ff, #581c87, #d8b4fe, #3b0764, #c084fc, #581c87)", nav("aura")),
  frame("back_to_back", "Yin Yang", "conic-gradient(#fafaf9 0 50%, #1c1917 50% 100%)", nav("sort")),
  frame("sandwich", "Sandwich", "linear-gradient(180deg, #d97706 0 30%, #84cc16 30% 42%, #ef4444 42% 58%, #fde047 58% 70%, #d97706 70%)", nav("core")),
  frame("packs_250", "Papercut", "repeating-conic-gradient(#fafaf9 0 9deg, #ef4444 9deg 12deg)", nav("packs")),
  frame("packs_777", "Jackpot", "repeating-conic-gradient(#fef9c3 0 10deg, #dc2626 10deg 20deg, #f59e0b 20deg 30deg)", nav("star")),
  frame("ten_10", "Barcode", "repeating-linear-gradient(90deg, #fafaf9 0 2px, #0c0a09 2px 4px, #fafaf9 4px 5px, #0c0a09 5px 9px)", nav("packs")),
  frame("days_30", "Calendar", "repeating-conic-gradient(#fafaf9 0 10deg, #ef4444 10deg 12deg)", nav("login")),
  frame("spent_50000", "Burning Money", "linear-gradient(0deg, #fef08a, #f97316 35%, #b91c1c 65%, #14532d)", "/coin.svg"),
  frame("saved_10000", "Dragon", "repeating-conic-gradient(#166534 0 8deg, #4ade80 8deg 12deg, #14532d 12deg 20deg)", "/coin.svg"),
  frame("streak_50", "Ivy", "repeating-conic-gradient(#14532d 0 14deg, #86efac 14deg 18deg)", nav("login")),
  frame("missions_7", "Hazard Tape", "repeating-linear-gradient(45deg, #facc15 0 7px, #1c1917 7px 14px)", nav("check")),
  frame("echo_100", "Sonar", "repeating-radial-gradient(circle at 50% 50%, #22d3ee 0 2px, #083344 2px 4px)", nav("echo")),
  frame("echo_best_row", "X-Ray", "conic-gradient(#ecfeff, #0891b2, #164e63, #ecfeff, #164e63, #0891b2, #ecfeff)", nav("search")),
  frame("given_big", "Gift Wrap", "repeating-linear-gradient(135deg, #be123c 0 8px, #fecdd3 8px 11px)", nav("gift")),
  frame("alphabet", "Crayon Box", "repeating-conic-gradient(#ef4444 0 24deg, #facc15 24deg 48deg, #3b82f6 48deg 72deg, #22c55e 72deg 96deg, #f97316 96deg 120deg)", nav("tag")),
  frame("trio_same", "Bullseye", "repeating-conic-gradient(#fafaf9 0 45deg, #dc2626 45deg 90deg)", nav("card")),
  frame("same_title", "Friendship Bracelet", "repeating-conic-gradient(#f472b6 0 12deg, #60a5fa 12deg 24deg, #fde047 24deg 36deg)", nav("friends")),
  frame("runway", "Leopard", "repeating-conic-gradient(#d97706 0 7deg, #451a03 7deg 11deg, #fbbf24 11deg 17deg, #78350f 17deg 20deg)", nav("star")),
  frame("masher", "Arcade", "conic-gradient(#f0abfc 0 25%, #22d3ee 25% 50%, #fde047 50% 75%, #fb7185 75%)", nav("star")),
  frame("sideways", "Horizon", "linear-gradient(90deg, #f97316 0 50%, #1e3a8a 50%)", nav("card")),
  frame("offline", "TV Static", "repeating-conic-gradient(#fafaf9 0 2deg, #292524 2deg 5deg, #a8a29e 5deg 7deg, #0c0a09 7deg 9deg)", nav("mute")),
  frame("s_password", "Terminal", "repeating-linear-gradient(0deg, #052e16 0 3px, #22c55e 3px 5px)", nav("lock")),
  frame("s_meow", "Calico", "conic-gradient(#fafaf9 0 20%, #ea580c 20% 38%, #fafaf9 38% 55%, #1c1917 55% 75%, #fafaf9 75% 85%, #ea580c 85%)", nav("search")),
  frame("t_1111", "Shooting Star", "conic-gradient(#0c0a09, #1e3a8a 60%, #93c5fd 85%, #fefce8 98%, #0c0a09)", nav("star")),
  frame("t_333", "Moonlight", "linear-gradient(135deg, #f8fafc, #94a3b8 40%, #0f172a 75%)", nav("clock")),
  frame("t_friday", "Bad Luck", "repeating-conic-gradient(#0c0a09 0 20deg, #7f1d1d 20deg 27deg)", nav("core")),
  frame("titles_100", "Fresh Grass", "repeating-conic-gradient(#65a30d 0 5deg, #365314 5deg 9deg, #a3e635 9deg 13deg)", nav("star")),
  frame("titles_150", "Zakiverse", "conic-gradient(from 45deg, #f97316, #facc15, #f97316, #7c3aed, #c4b5fd, #7c3aed, #f97316)", "/logo.svg"),

  cover("cards_50", "Card Rain", "linear-gradient(160deg, #1e3a8a, #0f172a)", nav("card")),
  cover("spectrum", "Full Spectrum", "linear-gradient(120deg, #44403c, #1d4ed8, #7e22ce, #b45309, #0e7490)", nav("core"), nav("flux"), nav("aura"), nav("zenith"), nav("eternal")),
  cover("eternal", "Eternal Sky", "linear-gradient(180deg, #1e1b4b, #6d28d9 60%, #22d3ee)", nav("eternal")),
  cover("zenith", "Zenith Dawn", "linear-gradient(180deg, #7c2d12, #f59e0b 70%, #fef3c7)", nav("zenith")),
  cover("echo_10", "Echo Chamber", "repeating-radial-gradient(circle at 50% 120%, #4c1d95 0 34px, #2e1065 34px 68px)", nav("echo")),
  cover("streak_7", "Good Morning", "linear-gradient(180deg, #38bdf8, #fde68a)", nav("login")),
  cover("golden_day", "Coin Shower", "linear-gradient(180deg, #78350f, #1c1917)", "/coin.svg"),
  cover("night", "Up Too Late", "radial-gradient(circle at 78% 24%, #fef9c3 0 26px, transparent 27px), linear-gradient(180deg, #020617, #1e3a8a)", nav("clock"), nav("star")),
  cover("all_events", "Party All Year", "linear-gradient(120deg, #be123c, #7e22ce, #0369a1)", "/event/new_year.svg", "/event/chinese_new_year.svg", "/event/valentine.svg", "/event/songkran.svg", "/event/halloween.svg", "/event/loy_krathong.svg", "/event/christmas.svg"),
  cover("day_20", "Purple Fire", "linear-gradient(0deg, #a21caf, #3b0764 60%, #0c0a09)", nav("aura")),
  cover("friends_3", "The Squad", "linear-gradient(140deg, #0f766e, #fbbf24)", nav("friends")),
  cover("reset", "8 PM Sharp", "linear-gradient(180deg, #312e81, #fb7185)", nav("bell")),

  picture("poke", "Annoyed", "#fca5a5", "#991b1b", nav("profile")),
  picture("indecisive", "Rerun", "#c4b5fd", "#4c1d95", nav("anime")),
  picture("sesame", "Detective", "#fde68a", "#92400e", nav("search")),
  picture("admirer", "Two of Us", "#fbcfe8", "#9d174d", nav("friends")),
  picture("statue", "Marble", "#f5f5f4", "#57534e", nav("shield")),
  picture("bottom", "Buried", "#a8a29e", "#1c1917", nav("packs")),
  picture("quiet", "No Reply", "#bae6fd", "#075985", nav("mail")),
  picture("logo", "The Z", "#fef3c7", "#6d28d9", "/logo.svg"),
  picture("bell", "Too Loud", "#fecdd3", "#be123c", nav("bell")),
  picture("silent", "Shhh", "#cbd5e1", "#1e293b", nav("mute")),
  picture("broke", "Last Coin", "#d6d3d1", "#292524", "/coin.svg"),
  picture("beginner", "Gift", "#bbf7d0", "#166534", nav("gift")),
]

const byCode = new Map(COSMETICS.map((item) => [ item.code, item ]))
const byChallenge = new Map(COSMETICS.map((item) => [ item.from, item ]))

export const cosmeticOf = (code: string) => byCode.get(code)

export const cosmeticFrom = (challenge: string) => byChallenge.get(challenge)

/** What to change on a profile to put it on. */
export const wearing = (item: Cosmetic): Partial<Record<CosmeticKind, string>> => ({ [item.kind]: item.code })
