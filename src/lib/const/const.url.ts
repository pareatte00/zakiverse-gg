export const Public = {
  Login:           "/login",
  DiscordCallback: "/auth/discord/callback",
} as const

export const Private = {
  Home:       "/",
  Collection: "/collection",
  Packs:      "/packs",
  Shop:       "/shop",
  Profile:    "/profile",
  Admin:      "/admin",
} as const

export const Admin = {
  Dashboard: "/admin",
  Cards:     {
    List:   "/admin/cards",
    Detail: (id: string) => `/admin/cards/${id}` as const,
  },
  Tags: {
    List:   "/admin/tags",
    Detail: (id: string) => `/admin/tags/${id}` as const,
  },
  Anime: {
    List:   "/admin/anime",
    Detail: (id: string) => `/admin/anime/${id}` as const,
  },
  Packs: {
    List:   "/admin/packs",
    Detail: (id: string) => `/admin/packs/${id}` as const,
  },
  Pools: {
    List:   "/admin/pools",
    Detail: (id: string) => `/admin/pools/${id}` as const,
  },
  CheckIns: {
    List:   "/admin/check-ins",
    Detail: (id: string) => `/admin/check-ins/${id}` as const,
  },
  Changes: {
    List:   "/admin/changes",
    Detail: (id: string) => `/admin/changes/${id}` as const,
  },
  // The API sends admins here to approve an AI client, and its chat tools link
  // to the detail pages; keep in step with src/service/mcp_oauth/oauth.go and
  // core/adminmcp/tools.go in zakiverse-api.
  ConnectMcp: "/admin/connect-mcp",
} as const

export const Route = {
  Public,
  Private,
  Admin,
} as const
