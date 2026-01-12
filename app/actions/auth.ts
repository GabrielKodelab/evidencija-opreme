'use server'

import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath, unstable_noStore } from 'next/cache'
import { redirect } from 'next/navigation'

export type UserRole = 'admin' | 'user'

export interface UserProfile {
  id: string
  email: string
  role: UserRole
}

export async function signUp(email: string, password: string) {
  const supabase = await createServerClient()
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  return data
}

export async function signIn(email: string, password: string) {
  const supabase = await createServerClient()
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  // Revalidate to update user session
  revalidatePath('/', 'layout')
  return data
}

export async function signOut() {
  const supabase = await createServerClient()
  
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(error.message)
  }

  // Revalidate layout to clear user session
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function getCurrentUser(): Promise<{ user: any; profile: UserProfile | null } | null> {
  // Use unstable_noStore only for auth checks to ensure security
  // But allow some caching for better performance
  unstable_noStore()
  
  const supabase = await createServerClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    return null
  }

  // Fetch profile data from database
  // Use .maybeSingle() to handle case where profile doesn't exist
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    // Profile might not exist yet, return user without profile
    return { user, profile: null }
  }

  return { user, profile }
}

export async function getUserRole(): Promise<UserRole | null> {
  const currentUser = await getCurrentUser()
  return currentUser?.profile?.role || null
}

export async function requireAuth() {
  const currentUser = await getCurrentUser()
  
  if (!currentUser) {
    redirect('/login')
  }
  
  return currentUser
}

export async function requireAdmin() {
  const currentUser = await requireAuth()
  
  if (currentUser.profile?.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required')
  }
  
  return currentUser
}

export async function deleteProfile() {
  const supabase = await createServerClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('Unauthorized')
  }
  
  // Delete user profile (this prevents access to the app)
  // Note: The auth user will remain in Supabase Auth, but without a profile
  // they won't be able to access the application
  const { error: profileError } = await supabase
    .from('user_profiles')
    .delete()
    .eq('id', user.id)
  
  if (profileError) {
    throw new Error(`Failed to delete profile: ${profileError.message}`)
  }
  
  // Delete user preferences
  const { error: preferencesError } = await supabase
    .from('user_preferences')
    .delete()
    .eq('user_id', user.id)
  
  // Preferences deletion is not critical, so we continue even if it fails
  
  // Sign out the user
  await supabase.auth.signOut()
  
  // Revalidate and redirect
  revalidatePath('/', 'layout')
  redirect('/login')
}