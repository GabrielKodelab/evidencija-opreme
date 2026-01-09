'use server'

import { createServerClient } from '@/lib/supabase-server'
import { unstable_noStore } from 'next/cache'

export interface UserPreferences {
  column_visibility: Record<string, boolean>
}

export async function getUserPreferences(): Promise<UserPreferences | null> {
  unstable_noStore()
  
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return null
  }

  const { data, error } = await supabase
    .from('user_preferences')
    .select('column_visibility')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error || !data) {
    return null
  }

  return {
    column_visibility: (data.column_visibility as Record<string, boolean>) || {},
  }
}

export async function saveUserPreferences(preferences: UserPreferences): Promise<void> {
  unstable_noStore()
  
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const { error } = await supabase
    .from('user_preferences')
    .upsert({
      user_id: user.id,
      column_visibility: preferences.column_visibility,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id',
    })

  if (error) {
    throw new Error(`Failed to save preferences: ${error.message}`)
  }
}

