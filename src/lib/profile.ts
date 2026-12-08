import type { Profile } from '@/types/database'

import { supabase } from '@/lib/supabase'

export const profileAPI = {
  /** Names of the signed-in user's roles; `[]` when signed out or on error. */
  async getCurrentRoleNames(): Promise<string[]> {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) return []

    const { data, error } = await supabase
      .from('profile_roles')
      .select('roles(name)')
      .eq('profile_id', session.user.id)
    if (error) {
      console.error(error)
      return []
    }
    return data.map((row) => row.roles.name)
  },

  async getCurrentProfile(): Promise<{
    data: Profile | null
    error: Error | null
  }> {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) {
      return { data: null, error: userError ?? new Error('Not authenticated') }
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    return {
      data,
      error: error as Error | null,
    }
  },

  async updateFullName(fullName: string): Promise<{
    data: Profile | null
    error: Error | null
  }> {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) {
      return { data: null, error: userError ?? new Error('Not authenticated') }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user.id)
      .select()
      .single()

    return {
      data,
      error: error as Error | null,
    }
  },
}
