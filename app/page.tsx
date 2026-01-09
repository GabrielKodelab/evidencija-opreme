import { Suspense } from 'react'
import { getEquipment } from '@/app/actions/equipment'
import { getCurrentUser } from '@/app/actions/auth'
import EquipmentTableClient from '@/components/EquipmentTableClient'

// Force dynamic rendering to always fetch fresh data
export const dynamic = 'force-dynamic'

function ErrorDisplay({ error }: { error: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-6 border border-red-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-red-900">Greška pri povezivanju</h2>
        </div>
        <p className="text-red-700 mb-2">{error}</p>
        <p className="text-sm text-slate-600">
          Provjerite jeste li postavili Supabase vjerodajnice u <code className="bg-slate-100 px-1 rounded">.env.local</code>
        </p>
      </div>
    </div>
  )
}

// Separate user data fetching for parallel loading
async function UserData() {
  const currentUser = await getCurrentUser()
  const userRole = currentUser?.profile?.role || null
  const userEmail = currentUser?.user?.email || null
  return { userRole, userEmail }
}

// Separate equipment data fetching
async function EquipmentData() {
  const equipment = await getEquipment()
  return equipment
}

// Main data component that fetches in parallel
async function TableData() {
  try {
    // Fetch both in parallel for faster loading
    const [equipment, userData] = await Promise.all([
      EquipmentData(),
      UserData(),
    ])
    
    return (
      <EquipmentTableClient 
        initialData={equipment} 
        userRole={userData.userRole} 
        userEmail={userData.userEmail} 
      />
    )
  } catch (error: any) {
    return <ErrorDisplay error={error.message} />
  }
}

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Suspense fallback={null}>
          <TableData />
        </Suspense>
      </div>
    </main>
  )
}
