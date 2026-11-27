declare global {
  namespace NodeJS {
    interface ProcessEnv {
      ADMIN_SESSION_SECRET?: string
      PAYLOAD_SECRET: string
      DATABASE_URL: string
      NEXT_PUBLIC_GA_PRIMARY_ID?: string
      NEXT_PUBLIC_GA_SECONDARY_ID?: string
      NEXT_PUBLIC_GTM_ID?: string
      NEXT_PUBLIC_SERVER_URL: string
      GOOGLE_PLACES_API_KEY?: string
      VERCEL_PROJECT_PRODUCTION_URL: string
    }
  }
}

// If this file has no import/export statements (i.e. is a script)
// convert it into a module by adding an empty export statement.
export {}
