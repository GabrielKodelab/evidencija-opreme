import { Suspense } from 'react'
import { getAllUsers } from '@/app/actions/admin'
import { createServerClient } from '@/lib/supabase-server'
import UserManagement from '@/components/UserManagement'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// Use revalidation to keep data fresh
export const revalidate = 300 // Revalidate every 5 minutes (client handles instant updates)

async function AdminContent() {
  // Fetch users, but don't block page render
  const users = await getAllUsers()
  return <UserManagement initialUsers={users} />
}

export default async function AdminPage() {
  // Lightweight admin check
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  
  if (profile?.role !== 'admin') {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-1">Upravljanje korisnicima</h1>
              <p className="text-slate-500 text-sm">Upravljajte ulogama korisnika</p>
            </div>
            <Link
              href="/"
              prefetch={true}
              className="px-4 py-2 text-sm text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors font-medium"
            >
              ← Natrag na opremu
            </Link>
          </div>
        </div>
        <Suspense fallback={
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
            <div className="p-6 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded"></div>
              ))}
            </div>
          </div>
        }>
          <AdminContent />
        </Suspense>
      </div>
    </div>
  )
}

