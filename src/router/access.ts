/**
 * Route access policy: which viewers may open a route at a given Access level.
 *
 * Imports nothing from Vue, the router or Supabase, so `vite.config.ts` can
 * use it to pick the SSG public paths without pulling in `.vue` files.
 */

export type AccessLevel =
  | 'public'
  | 'guest'
  | 'signed-in'
  | 'admin'
  | 'super-admin'

/** Lazily answers questions about the current viewer. */
export interface ViewerSource {
  isSignedIn(): Promise<boolean>
  /** Called only for `admin` and `super-admin` routes. */
  roleNames(): Promise<string[]>
}

export type AccessDecision =
  | { kind: 'allow' }
  | { kind: 'redirect'; to: '/login' | '/dashboard'; replace?: boolean }

const ADMIN_ROLE = 'admin'
const SUPER_ADMIN_ROLE = 'super_admin'

const allow: AccessDecision = { kind: 'allow' }

export async function decideAccess(
  level: AccessLevel,
  viewer: ViewerSource,
): Promise<AccessDecision> {
  if (level === 'public') return allow

  const signedIn = await viewer.isSignedIn().catch(() => false)

  if (level === 'guest') {
    return signedIn ? { kind: 'redirect', to: '/dashboard', replace: true } : allow
  }
  if (!signedIn) return { kind: 'redirect', to: '/login' }
  if (level === 'signed-in') return allow

  const roles = await viewer.roleNames().catch((): string[] => [])
  const allowed =
    level === 'admin'
      ? roles.includes(ADMIN_ROLE) || roles.includes(SUPER_ADMIN_ROLE)
      : roles.includes(SUPER_ADMIN_ROLE)
  return allowed ? allow : { kind: 'redirect', to: '/dashboard' }
}

/**
 * Whether vite-ssg should pre-render this route: an SSG public path is at the
 * `public` or `guest` Access level and has no `:param` segment.
 *
 * `meta.access` is typed loosely because `vite.config.ts` sees vue-router's
 * un-augmented `RouteMeta`.
 */
export function isPrerendered(route: {
  path: string
  meta?: { access?: unknown }
}): boolean {
  const access = route.meta?.access
  return (access === 'public' || access === 'guest') && !route.path.includes(':')
}
