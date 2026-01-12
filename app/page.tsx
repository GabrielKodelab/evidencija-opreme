import { Suspense } from 'react'
import { getEquipment } from '@/app/actions/equipment'
import { createServerClient } from '@/lib/supabase-server'
import EquipmentTableClient from '@/components/EquipmentTableClient'

// This page is a server component - data is fetched on the server
// Only the interactive table is client-side

// Use longer revalidation since we have client-side cache for instant updates
// Server cache serves as backup, client cache provides instant navigation
export const revalidate = 300 // Revalidate every 5 minutes (client cache handles instant updates)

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
// Uses lightweight auth check - only gets role, not full user object
async function UserData() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { userRole: null, userEmail: null }
  }
  
  // Quick role lookup - single optimized query
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle()
  
  return {
    userRole: (profile?.role as 'admin' | 'user') || null,
    userEmail: profile?.email || user.email || null,
  }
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
        <Suspense fallback={
          <div className="w-full space-y-6">
            {/* Header Skeleton */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-pulse">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <div className="h-8 bg-slate-200 rounded w-64 mb-2"></div>
                  <div className="h-4 bg-slate-200 rounded w-48"></div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-8 bg-slate-200 rounded w-32"></div>
                  <div className="h-8 bg-slate-200 rounded w-24"></div>
                </div>
              </div>
            </div>
            {/* Table Skeleton */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-16 bg-slate-100 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        }>
          <TableData />
        </Suspense>
      </div>
    </main>
  )
}
