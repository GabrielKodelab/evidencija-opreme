import { getAllUsers } from '@/app/actions/admin'
import { requireAdmin } from '@/app/actions/auth'
import UserManagement from '@/components/UserManagement'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  // Ensure user is admin
  try {
    await requireAdmin()
  } catch {
    redirect('/')
  }

  const users = await getAllUsers()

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
              className="px-4 py-2 text-sm text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors font-medium"
            >
              ← Natrag na opremu
            </Link>
          </div>
        </div>
        <UserManagement initialUsers={users} />
      </div>
    </div>
  )
}

