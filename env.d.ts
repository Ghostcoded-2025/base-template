/// <reference types="vite/client" />

import type { AccessLevel } from './src/router/access'

declare module 'vue-router' {
  interface RouteMeta {
    /** Who may open this route; see the Route access policy in `src/router/access.ts`. */
    access: AccessLevel
  }
}

export {}
