'use server'

import { createServerClient } from '@/lib/supabase-server'
import { Equipment } from '@/types/equipment'
import { revalidatePath } from 'next/cache'
import { requireAuth, requireAdmin } from './auth'

export async function getEquipment(): Promise<Equipment[]> {
  // Lightweight auth check - just verify user exists, don't fetch full profile
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  
  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch equipment: ${error.message}`)
  }

  return data || []
}

export async function getEquipmentById(id: string): Promise<Equipment | null> {
  // Lightweight auth check - just verify user exists
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  
  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to fetch equipment: ${error.message}`)
  }

  return data
}

export async function updateEquipment(id: string, data: Partial<Equipment>): Promise<Equipment> {
  // Lightweight admin check - only check role, not full user object
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  
  // Quick role check - single query
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  
  if (profile?.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required')
  }
  
  const supabase2 = await createServerClient()
  const { data: updated, error } = await supabase
    .from('equipment')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update equipment: ${error.message}`)
  }

  // Don't revalidate - client cache handles updates instantly
  // Server cache will update on next request (within 5 min revalidation window)
  // This prevents blocking server renders
  // revalidatePath(`/equipment/${id}`, 'page') // Removed - client cache handles this
  return updated
}

export async function deleteEquipment(id: string): Promise<void> {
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
  
  const { error } = await supabase
    .from('equipment')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Failed to delete equipment: ${error.message}`)
  }

  // Don't revalidate - client cache handles updates instantly
  // Server cache will update on next request (within 5 min revalidation window)
  // This prevents blocking server renders
  // revalidatePath('/', 'page') // Removed - client cache handles this
  // revalidatePath(`/equipment/${id}`, 'page') // Removed - client cache handles this
}

export async function addEquipment(data: Omit<Equipment, 'id' | 'created_at' | 'updated_at'>): Promise<Equipment> {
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
  
  const { data: newEquipment, error } = await supabase
    .from('equipment')
    .insert([data])
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to add equipment: ${error.message}`)
  }

  // Don't revalidate - client cache handles updates instantly
  // Server cache will update on next request (within 5 min revalidation window)
  // This prevents blocking server renders
  // revalidatePath('/', 'page') // Removed - client cache handles this
  return newEquipment
}

