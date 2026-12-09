import type { AuthChangeEvent, User } from '@supabase/supabase-js'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'

import { routes, setupRouterGuards } from '@/router'
import { useAccountStore } from '@/stores/account'
import { useSessionStore } from '@/stores/session'
import type { Profile } from '@/types/database'

import { type AuthEventSource, startSessionLifecycle } from './session-lifecycle'

// The Supabase client is the system boundary; nothing here may reach it.
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
const profileAPI = vi.hoisted(() => ({
  getCurrentRoleNames: vi.fn<() => Promise<string[]>>(),
  getCurrentProfile:
    vi.fn<() => Promise<{ data: Profile | null; error: Error | null }>>(),
}))
vi.mock('@/lib/profile', () => ({ profileAPI }))

const alice = { id: 'u1', email: 'alice@example.com' } as User
const aliceProfile = { id: 'u1', full_name: 'Alice' } as Profile

/** Server-side truth the stubs read from. */
let serverRoles: string[]

class FakeAuth implements AuthEventSource {
  user: User | null = null
  private listeners = new Set<(e: AuthChangeEvent, u: User | null) => void>()

  getCurrentUser() {
    return Promise.resolve(this.user)
  }

  onAuthStateChange(cb: (e: AuthChangeEvent, u: User | null) => void) {
    this.listeners.add(cb)
    return () => {
      this.listeners.delete(cb)
    }
  }

  /** Like Supabase via the adapter, SIGNED_OUT arrives after signOut resolves. */
  signOut() {
    setTimeout(() => {
      this.emit('SIGNED_OUT', null)
    })
    return Promise.resolve()
  }

  emit(event: AuthChangeEvent, user: User | null) {
    this.user = user
    for (const cb of this.listeners) cb(event, user)
  }
}

const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r))
}

function makeRouter(auth: FakeAuth): Router {
  const Stub = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: routes.map((r) =>
      'component' in r && r.component ? { ...r, component: Stub } : r,
    ),
  })
  setupRouterGuards(router, {
    isSignedIn: async () => (await auth.getCurrentUser()) !== null,
    roleNames: () => profileAPI.getCurrentRoleNames(),
  })
  return router
}

let auth: FakeAuth
let router: Router
let navigations: string[]

/** Loads the page at `path` as `user`, then starts the lifecycle. */
async function startOn(path: string, user: User | null) {
  auth.user = user
  await router.push(path)
  await router.isReady()
  navigations = []
  const lifecycle = startSessionLifecycle({ auth, router })
  await settle()
  return lifecycle
}

beforeEach(() => {
  setActivePinia(createPinia())
  serverRoles = []
  profileAPI.getCurrentRoleNames.mockReset()
  profileAPI.getCurrentRoleNames.mockImplementation(() =>
    Promise.resolve(serverRoles),
  )
  profileAPI.getCurrentProfile.mockReset()
  profileAPI.getCurrentProfile.mockResolvedValue({
    data: aliceProfile,
    error: null,
  })
  auth = new FakeAuth()
  router = makeRouter(auth)
  navigations = []
  router.afterEach((to, _from, failure) => {
    if (!failure) navigations.push(to.fullPath)
  })
})

describe('startSessionLifecycle', () => {
  it('signed-out start: clears the stores, marks the auth check done, reads nothing', async () => {
    await startOn('/', null)

    const session = useSessionStore()
    expect(session.authChecked).toBe(true)
    expect(session.isAuthenticated).toBe(false)
    expect(useAccountStore().profile).toBeNull()
    expect(profileAPI.getCurrentRoleNames).not.toHaveBeenCalled()
    expect(profileAPI.getCurrentProfile).not.toHaveBeenCalled()
  })

  it('signed-in reload on /login: guard sends to /dashboard, stores filled', async () => {
    serverRoles = ['admin']
    await startOn('/login', alice)

    const session = useSessionStore()
    expect(session.authChecked).toBe(true)
    expect(session.authUser).toEqual({ id: 'u1', email: 'alice@example.com' })
    expect(session.canAccessAdmin).toBe(true)
    expect(useAccountStore().profile).toEqual(aliceProfile)
    expect(router.currentRoute.value.fullPath).toBe('/dashboard')
  })

  it('SIGNED_IN while on /login: ends on /dashboard with one navigation', async () => {
    await startOn('/login', null)

    auth.emit('SIGNED_IN', alice)
    await settle()

    expect(useSessionStore().isAuthenticated).toBe(true)
    expect(useAccountStore().profile).toEqual(aliceProfile)
    expect(navigations).toEqual(['/dashboard'])
  })

  it('TOKEN_REFRESHED on /admin after roles were revoked: ends on /dashboard', async () => {
    serverRoles = ['admin']
    await startOn('/admin', alice)
    expect(router.currentRoute.value.fullPath).toBe('/admin')

    serverRoles = []
    auth.emit('TOKEN_REFRESHED', alice)
    await settle()

    expect(useSessionStore().canAccessAdmin).toBe(false)
    expect(router.currentRoute.value.fullPath).toBe('/dashboard')
  })

  it('TOKEN_REFRESHED with nothing changed: route unchanged', async () => {
    serverRoles = ['admin']
    await startOn('/admin', alice)

    auth.emit('TOKEN_REFRESHED', alice)
    await settle()

    expect(useSessionStore().canAccessAdmin).toBe(true)
    expect(router.currentRoute.value.fullPath).toBe('/admin')
  })

  it('TOKEN_REFRESHED with nothing changed: query and hash kept', async () => {
    await startOn('/dashboard?tab=billing#plan', alice)

    auth.emit('TOKEN_REFRESHED', alice)
    await settle()

    expect(router.currentRoute.value.fullPath).toBe('/dashboard?tab=billing#plan')
  })

  it('first load fails: still marks the auth check done and subscribes', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(vi.fn())
    profileAPI.getCurrentRoleNames.mockRejectedValueOnce(new Error('offline'))
    await startOn('/dashboard', alice)

    expect(useSessionStore().authChecked).toBe(true)
    expect(logged).toHaveBeenCalled()

    serverRoles = ['admin']
    auth.emit('TOKEN_REFRESHED', alice)
    await settle()

    expect(useSessionStore().canAccessAdmin).toBe(true)
    logged.mockRestore()
  })

  it('reload after an event fails: logged, not left unhandled', async () => {
    await startOn('/dashboard', alice)
    const logged = vi.spyOn(console, 'error').mockImplementation(vi.fn())
    profileAPI.getCurrentRoleNames.mockRejectedValueOnce(new Error('offline'))
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)

    auth.emit('TOKEN_REFRESHED', alice)
    await settle()

    process.off('unhandledRejection', unhandled)
    expect(unhandled).not.toHaveBeenCalled()
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
  })

  it('USER_UPDATED reloads the Profile', async () => {
    await startOn('/dashboard', alice)
    const renamed = { ...aliceProfile, full_name: 'Alice B' }
    profileAPI.getCurrentProfile.mockResolvedValue({
      data: renamed,
      error: null,
    })

    auth.emit('USER_UPDATED', alice)
    await settle()

    expect(useAccountStore().profile).toEqual(renamed)
  })

  it('INITIAL_SESSION: no reloads', async () => {
    await startOn('/dashboard', alice)
    profileAPI.getCurrentProfile.mockClear()
    profileAPI.getCurrentRoleNames.mockClear()

    auth.emit('INITIAL_SESSION', alice)
    await settle()

    expect(profileAPI.getCurrentProfile).not.toHaveBeenCalled()
    expect(profileAPI.getCurrentRoleNames).not.toHaveBeenCalled()
    expect(navigations).toEqual([])
  })

  it('SIGNED_OUT: clears both stores', async () => {
    await startOn('/dashboard', alice)

    auth.emit('SIGNED_OUT', null)
    await settle()

    expect(useSessionStore().isAuthenticated).toBe(false)
    expect(useSessionStore().authUser).toBeNull()
    expect(useAccountStore().profile).toBeNull()
  })

  it('signOut(): ends on / with the stores cleared once', async () => {
    const lifecycle = await startOn('/dashboard', alice)
    let clears = 0
    useSessionStore().$onAction(({ name }) => {
      if (name === 'clear') clears++
    })

    await lifecycle.signOut()
    await settle()

    expect(router.currentRoute.value.fullPath).toBe('/')
    expect(useSessionStore().isAuthenticated).toBe(false)
    expect(useAccountStore().profile).toBeNull()
    expect(clears).toBe(1)
  })

  it('stop(): later events do nothing', async () => {
    const lifecycle = await startOn('/login', null)

    lifecycle.stop()
    auth.emit('SIGNED_IN', alice)
    await settle()

    expect(useSessionStore().isAuthenticated).toBe(false)
    expect(navigations).toEqual([])
  })
})
