'use server'

import { createServerClient } from '@/lib/supabase-server'
import { Equipment } from '@/types/equipment'
import { revalidatePath } from 'next/cache'
import { requireAuth, requireAdmin } from './auth'

export async function getEquipment(): Promise<Equipment[]> {
  // All authenticated users can read equipment
  await requireAuth()
  
  const supabase = await createServerClient()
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
  // All authenticated users can read equipment
  await requireAuth()
  
  const supabase = await createServerClient()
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
  // Only admins can update equipment
  await requireAdmin()
  
  const supabase = await createServerClient()
  const { data: updated, error } = await supabase
    .from('equipment')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update equipment: ${error.message}`)
  }

  // Don't revalidate - we update local state in the component to preserve pagination
  // revalidatePath('/')
  return updated
}

export async function deleteEquipment(id: string): Promise<void> {
  // Only admins can delete equipment
  await requireAdmin()
  
  const supabase = await createServerClient()
  const { error } = await supabase.from('equipment').delete().eq('id', id)

  if (error) {
    throw new Error(`Failed to delete equipment: ${error.message}`)
  }

  revalidatePath('/')
}

export async function addEquipment(data: Omit<Equipment, 'id' | 'created_at' | 'updated_at'>): Promise<Equipment> {
  // Only admins can add equipment
  await requireAdmin()
  
  const supabase = await createServerClient()
  const { data: newEquipment, error } = await supabase
    .from('equipment')
    .insert([data])
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to add equipment: ${error.message}`)
  }

  revalidatePath('/')
  return newEquipment
}

