'use server'

import { createServerClient } from '@/lib/supabase-server'
import { requireAdmin } from './auth'
import { revalidatePath } from 'next/cache'

export interface UserWithProfile {
  id: string
  email: string
  role: 'admin' | 'user'
  created_at: string
}

export async function getAllUsers(): Promise<UserWithProfile[]> {
  // Only admins can view all users
  await requireAdmin()
  
  const supabase = await createServerClient()
  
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
  // Only admins can update user roles
  await requireAdmin()
  
  // Prevent admins from removing their own admin role
  const currentUser = await requireAdmin()
  if (currentUser.user.id === userId && newRole === 'user') {
    throw new Error('You cannot remove your own admin role')
  }
  
  const supabase = await createServerClient()
  
  const { error } = await supabase
    .from('user_profiles')
    .update({ role: newRole })
    .eq('id', userId)

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`)
  }

  revalidatePath('/admin')
  revalidatePath('/') // Also revalidate the home page so user role updates are reflected
}

