import type { AuthChangeEvent, User } from '@supabase/supabase-js'
import type { Router } from 'vue-router'

import { authAPI } from '@/lib/auth'
import { useAccountStore } from '@/stores/account'
import { useSessionStore } from '@/stores/session'

/** Where the Session lifecycle reads the signed-in user and hears auth events. */
export interface AuthEventSource {
  /** Checks the user with the server; `null` when signed out or on error. */
  getCurrentUser(): Promise<User | null>
  /** Returns an unsubscribe function. */
  onAuthStateChange(
    cb: (event: AuthChangeEvent, user: User | null) => void,
  ): () => void
  signOut(): Promise<void>
}

export interface SessionLifecycle {
  signOut(): Promise<void>
  stop(): void
}

/**
 * The Session lifecycle: the one place that fills or clears the Session store
 * and Account store in response to auth events. Start it once, on the client.
 */
export function startSessionLifecycle(deps: {
  auth: AuthEventSource
  router: Router
}): SessionLifecycle {
  const { auth, router } = deps
  const session = useSessionStore()
  const account = useAccountStore()

  function clearStores() {
    session.clear()
    account.clear()
  }

  async function reloadProfileAndRoles() {
    await Promise.all([account.refreshProfile(), session.loadRoles()])
  }

  /**
   * Reloads the Profile and roles, then re-navigates to the current route so
   * the Route guard decides again (a no-op when nothing changed).
   */
  async function reloadAndRerunGuard() {
    await reloadProfileAndRoles()
    if (isStopped()) return
    const current = router.currentRoute.value
    await router.replace({ path: current.fullPath, force: true })
  }

  let stopped = false
  // A call, not a read, so TypeScript doesn't narrow `stopped` across awaits.
  const isStopped = () => stopped
  let unsubscribe: (() => void) | null = null

  // The Route guard already ran on the first navigation, so the first load
  // only fills the stores.
  void (async () => {
    const user = await auth.getCurrentUser()
    if (isStopped()) return
    if (user) {
      session.setFromAuthUser(user)
      await reloadProfileAndRoles()
    } else {
      clearStores()
    }
    session.markReady()
    if (isStopped()) return
    unsubscribe = auth.onAuthStateChange((event, eventUser) => {
      void onAuthEvent(event, eventUser)
    })
  })()

  async function onAuthEvent(event: AuthChangeEvent, user: User | null) {
    if (isStopped()) return
    if (!user) {
      clearStores()
      return
    }
    switch (event) {
      case 'SIGNED_IN':
      case 'TOKEN_REFRESHED':
      case 'USER_UPDATED':
        session.setFromAuthUser(user)
        await reloadAndRerunGuard()
        return
      default:
        return
    }
  }

  return {
    async signOut() {
      await auth.signOut()
      await router.push('/')
    },
    stop() {
      stopped = true
      unsubscribe?.()
    },
  }
}

/** The production AuthEventSource, backed by `authAPI`. */
export const authEventSource: AuthEventSource = {
  async getCurrentUser() {
    const { data, error } = await authAPI.getCurrentUser()
    return error ? null : data.user
  },

  onAuthStateChange(cb) {
    const {
      data: { subscription },
    } = authAPI.onAuthStateChange((event, session) => {
      // Supabase holds a lock while running this callback; calling back into
      // `supabase.auth` from inside it can deadlock, so hand off first.
      setTimeout(() => {
        cb(event, session?.user ?? null)
      }, 0)
    })
    return () => {
      subscription.unsubscribe()
    }
  },

  async signOut() {
    const { error } = await authAPI.signOut()
    if (error) throw error
  },
}
