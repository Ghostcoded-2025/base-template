import type { AuthChangeEvent, User } from '@supabase/supabase-js'

import { supabase } from '@/lib/supabase'

export const authAPI = {
  async signUp(
    email: string,
    password: string,
    options?: { fullName?: string; emailRedirectTo?: string }
  ) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: options?.emailRedirectTo,
        ...(options?.fullName
          ? { data: { full_name: options.fullName } }
          : {}),
      },
    })
    return { data, error }
  },

  async signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password })
  },

  async signOut() {
    return supabase.auth.signOut()
  },

  async getCurrentUser() {
    return supabase.auth.getUser()
  },

  /** The user as checked with the server; `null` when signed out or on error. */
  async getSignedInUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getUser()
    return error ? null : data.user
  },

  /** Calls `callback` with each auth event and its user; returns an unsubscribe function. */
  onAuthStateChange(
    callback: (event: AuthChangeEvent, user: User | null) => void
  ): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase holds a lock while running this callback; calling back into
      // `supabase.auth` from inside it can deadlock, so hand off first.
      setTimeout(() => {
        callback(event, session?.user ?? null)
      }, 0)
    })
    return () => {
      subscription.unsubscribe()
    }
  },
}
