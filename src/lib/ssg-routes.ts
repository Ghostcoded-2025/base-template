/** Public paths pre-rendered into static HTML at build time. */
export const SSG_PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/install-app',
])

/**
 * Filters vite-ssg route paths to the set we want as static HTML.
 * Called from `ssgOptions.includedRoutes` in `vite.config.ts`.
 */
export function resolveIncludedSsgRoutes(paths: string[]): string[] {
  return paths.filter((path) => SSG_PUBLIC_PATHS.has(path))
}
