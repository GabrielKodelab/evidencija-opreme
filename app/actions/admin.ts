'use server'

import { createServerClient } from '@/lib/supabase-server'

export interface UserWithProfile {
  id: string
  email: string
  role: 'admin' | 'user'
  created_at: string
}

export async function getAllUsers(): Promise<UserWithProfile[]> {
  // Lightweight admin check
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  
  if (profile?.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required')
  }
  
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch users: ${error.message}`)
  }

  return data || []
}

export async function updateUserRole(userId: string, newRole: 'admin' | 'user'): Promise<void> {
  // Lightweight admin check
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  
  if (profile?.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required')
  }
  
  // Prevent admins from removing their own admin role
  if (user.id === userId && newRole === 'user') {
    throw new Error('You cannot remove your own admin role')
  }
  
  const { error } = await supabase
    .from('user_profiles')
    .update({ role: newRole })
    .eq('id', userId)

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`)
  }

  // Don't revalidate - client handles updates instantly
  // Server cache will update on next request (within 5 min revalidation window)
  // revalidatePath('/admin', 'page') // Removed - client handles this
}

