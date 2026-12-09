<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, onUnmounted } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'

import ClientOnly from '@/components/ClientOnly.vue'
import { isOpenWhenSignedOut } from '@/router/access'
import { useShowInstallNavLink } from '@/lib/pwa'
import {
  authEventSource,
  type SessionLifecycle,
  startSessionLifecycle,
} from '@/lib/session-lifecycle'
import { useSessionStore } from '@/stores/session'

const route = useRoute()
const router = useRouter()
const sessionStore = useSessionStore()
const { isAuthenticated, rolesLoaded, canAccessAdmin, authChecked } =
  storeToRefs(sessionStore)

// The lifecycle never starts under SSR, so pre-rendered HTML shows the page.
const isLoading = computed(() => !import.meta.env.SSR && !authChecked.value)

const isLoginPage = computed(() => route.path === '/login')
const isRegisterPage = computed(() => route.path === '/register')
const showGuestNav = computed(
  () =>
    !isAuthenticated.value && isOpenWhenSignedOut(route.meta.access)
)
const showAdminNav = computed(
  () => rolesLoaded.value && canAccessAdmin.value
)

const showInstallNavLink = useShowInstallNavLink()

let lifecycle: SessionLifecycle | null = null

onMounted(() => {
  lifecycle = startSessionLifecycle({ auth: authEventSource, router })
})

onUnmounted(() => {
  lifecycle?.stop()
})

const handleSignOut = async () => {
  try {
    await lifecycle?.signOut()
  } catch (e) {
    console.error('Error signing out:', e)
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 text-gray-900">
    <div
      v-if="isLoading"
      class="min-h-screen flex items-center justify-center"
    >
      <p class="text-sm text-gray-600">
        Loading…
      </p>
    </div>

    <div v-else>
      <nav
        v-if="
          showGuestNav ||
            (isAuthenticated && !isLoginPage && !isRegisterPage)
        "
        class="border-b border-gray-200 bg-white"
      >
        <div class="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <template v-if="showGuestNav">
            <router-link
              to="/"
              class="text-sm font-medium"
            >
              App
            </router-link>
            <div class="flex items-center gap-4 text-sm">
              <ClientOnly>
                <router-link
                  v-if="showInstallNavLink"
                  to="/install-app"
                  class="text-gray-600 hover:text-gray-900"
                >
                  Install app
                </router-link>
              </ClientOnly>
              <router-link
                to="/login"
                class="text-gray-600 hover:text-gray-900"
              >
                Login
              </router-link>
            </div>
          </template>
          <template v-else>
            <router-link
              to="/dashboard"
              class="text-sm font-medium"
            >
              App
            </router-link>
            <div class="flex items-center gap-4 text-sm">
              <router-link
                to="/dashboard"
                class="text-gray-600 hover:text-gray-900"
              >
                Dashboard
              </router-link>
              <ClientOnly>
                <router-link
                  v-if="showInstallNavLink"
                  to="/install-app"
                  class="text-gray-600 hover:text-gray-900"
                >
                  Install app
                </router-link>
              </ClientOnly>
              <router-link
                v-if="showAdminNav"
                to="/admin"
                class="text-gray-600 hover:text-gray-900"
              >
                Admin
              </router-link>
              <button
                type="button"
                class="text-gray-600 hover:text-gray-900"
                @click="handleSignOut"
              >
                Sign out
              </button>
            </div>
          </template>
        </div>
      </nav>

      <main>
        <RouterView />
      </main>
    </div>
  </div>
</template>
