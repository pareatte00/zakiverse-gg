export const Env = {
  mainUrl:          process.env.MAIN_URL!,
  apiUrl:           process.env.API_URL!,
  systemServiceKey: process.env.SYSTEM_SERVICE_KEY!,
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY,
  public:           {
    api:     process.env.NEXT_PUBLIC_API_URL!,
    discord: {
      clientId:    process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
      redirectUri: process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI!,
    },
    firebase: {
      apiKey:          process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
      authDomain:      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
      projectId:       process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
      appId:           process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
      // Local development only, e.g. http://127.0.0.1:9099
      authEmulatorUrl: process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL,
    },
  },
} as const
