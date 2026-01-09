import { Suspense } from 'react'
import { getEquipmentById } from '@/app/actions/equipment'
import { getCurrentUser } from '@/app/actions/auth'
import { redirect } from 'next/navigation'
import { EquipmentDetailsClient } from '@/components/EquipmentDetailsClient'
import { Equipment } from '@/types/equipment'

// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function EquipmentDetailsWrapper({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  
  // Check authentication first
  const currentUser = await getCurrentUser()
  if (!currentUser) {
    redirect('/login')
  }

  // Try to fetch equipment server-side for initial render (SSR)
  // This will be fast if prefetched, but client will handle if slow
  let initialData: Equipment | null = null
  try {
    initialData = await getEquipmentById(id)
  } catch {
    // If server fetch fails, client will handle it
    initialData = null
  }

  const userRole = currentUser?.profile?.role || null

  return <EquipmentDetailsClient id={id} initialData={initialData} userRole={userRole} />
}

export default function EquipmentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <EquipmentDetailsWrapper params={params} />
    </Suspense>
  )
}

