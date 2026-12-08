import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type PluginOption } from 'vite'
import vue from '@vitejs/plugin-vue'

import { isPrerendered, type PrerenderCandidate } from './src/router/access'

// https://vite.dev/config/
export default defineConfig(async ({ command }) => {
  const plugins: PluginOption[] = [vue()]

  // Only enable devtools in dev mode to avoid localStorage errors during build
  if (command === 'serve') {
    try {
      const vueDevTools = (await import('vite-plugin-vue-devtools')).default
      plugins.push(vueDevTools())
    } catch {
      // Devtools not available, continue without it
    }
  }

  return {
    plugins,
    server: {
      port: 5173,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    ssgOptions: {
      script: 'async',
      formatting: 'minify',
      // SSG public paths are derived from each route's Access level (ADR-0007).
      includedRoutes(
        paths: string[],
        routes: readonly PrerenderCandidate[],
      ) {
        const prerendered = new Set(
          routes.filter((route) => isPrerendered(route)).map((route) => route.path),
        )
        return paths.filter((path) => prerendered.has(path))
      },
    },
  }
})
