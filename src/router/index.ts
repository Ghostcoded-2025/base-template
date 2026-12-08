import {
  type RouteMeta,
  type Router,
  type RouteRecordRaw,
} from 'vue-router'

import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import { decideAccess, type ViewerSource } from './access'
import { profileAPI } from '@/lib/profile'
import { authAPI } from '@/lib/auth'

/** A route record that must declare its Access level in `meta.access`. */
type AppRouteRecord = RouteRecordRaw & { meta: RouteMeta }

export function replaceWithDashboardIfOnGuestAuthPath(r: Router): void {
  if (r.currentRoute.value.meta.access === 'guest') {
    void r.replace({ path: '/dashboard' })
  }
}

export const routes: AppRouteRecord[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/LandingView.vue'),
    meta: { access: 'public' },
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { access: 'guest' },
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView,
    meta: { access: 'guest' },
  },
  {
    path: '/install-app',
    name: 'install-app',
    component: () => import('../views/InstallAppView.vue'),
    meta: { access: 'public' },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { access: 'signed-in' },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../views/AdminDashboardView.vue'),
    meta: { access: 'admin' },
  },
  // Redirect-only records resolve before the guard runs; their `access` only
  // keeps them out of the SSG public paths.
  {
    path: '/admin/admin-management',
    redirect: '/admin/management',
    meta: { access: 'super-admin' },
  },
  {
    path: '/admin/management',
    name: 'admin-management',
    component: () => import('../views/AdminManagementView.vue'),
    meta: { access: 'super-admin' },
  },
  // Without a catch-all, an unknown URL matches nothing and has no Access level.
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
    meta: { access: 'signed-in' },
  },
]

/** At build time nobody is signed in. */
const anonymousViewer: ViewerSource = {
  isSignedIn: () => Promise.resolve(false),
  roleNames: () => Promise.resolve([]),
}

/** Reads the session through the lib layer, never Pinia (ADR-0002). */
const sessionViewer: ViewerSource = {
  async isSignedIn() {
    const { data } = await authAPI.getCurrentUser()
    return data.user !== null
  },
  roleNames: () => profileAPI.getCurrentRoleNames(),
}

export function setupRouterGuards(router: Router): void {
  const viewer = import.meta.env.SSR ? anonymousViewer : sessionViewer

  router.beforeEach(async (to) => {
    const decision = await decideAccess(to.meta.access, viewer)
    if (decision.kind === 'allow') return true
    return { path: decision.to, replace: decision.replace ?? false }
  })
}
