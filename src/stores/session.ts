import type { User } from '@supabase/supabase-js'
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { profileAPI } from '@/lib/profile'
import { ADMIN_ROLE, SUPER_ADMIN_ROLE } from '@/router/access'

export interface AuthUserSnapshot { id: string; email: string | null }

export const useSessionStore = defineStore('session', () => {
  const isAuthenticated = ref(false)
  const authUser = ref<AuthUserSnapshot | null>(null)
  const isAdmin = ref(false)
  const isSuperAdmin = ref(false)
  const rolesLoaded = ref(false)
  /** Set by the Session lifecycle once the first auth check has finished. */
  const authChecked = ref(false)

  const canAccessAdmin = computed(
    () => isAdmin.value || isSuperAdmin.value
  )

  function setFromAuthUser(user: User | null) {
    if (!user) {
      isAuthenticated.value = false
      authUser.value = null
      isAdmin.value = false
      isSuperAdmin.value = false
      rolesLoaded.value = false
      return
    }
    isAuthenticated.value = true
    authUser.value = {
      id: user.id,
      email: user.email ?? null,
    }
  }

  async function loadRoles() {
    if (!isAuthenticated.value) {
      isAdmin.value = false
      isSuperAdmin.value = false
      rolesLoaded.value = true
      return
    }
    // Keep `rolesLoaded` as is while refetching, so the nav doesn't flicker.
    const roleNames = await profileAPI.getCurrentRoleNames()
    isAdmin.value = roleNames.includes(ADMIN_ROLE)
    isSuperAdmin.value = roleNames.includes(SUPER_ADMIN_ROLE)
    rolesLoaded.value = true
  }

  function markAuthChecked() {
    authChecked.value = true
  }

  function clear() {
    isAuthenticated.value = false
    authUser.value = null
    isAdmin.value = false
    isSuperAdmin.value = false
    rolesLoaded.value = false
  }

  return {
    isAuthenticated,
    authUser,
    isAdmin,
    isSuperAdmin,
    rolesLoaded,
    canAccessAdmin,
    authChecked,
    markAuthChecked,
    setFromAuthUser,
    loadRoles,
    clear,
  }
})
