'use client'

import { useState } from 'react'
import { updateUserRole } from '@/app/actions/admin'
import { UserWithProfile } from '@/app/actions/admin'
import { useRouter } from 'next/navigation'

interface UserManagementProps {
  initialUsers: UserWithProfile[]
}

export default function UserManagement({ initialUsers }: UserManagementProps) {
  const router = useRouter()
  const [users, setUsers] = useState(initialUsers)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleRoleChange = async (userId: string, newRole: 'admin' | 'user') => {
    setUpdating(userId)
    setError(null)

    try {
      await updateUserRole(userId, newRole)
      // Update local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ))
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Greška pri ažuriranju uloge')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {error && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-4">
          <div className="flex items-center gap-2 text-red-700 text-sm">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b-2 border-slate-300">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Uloga
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Datum registracije
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Akcije
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                  Nema korisnika
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.role === 'admin'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {user.role === 'admin' ? 'Admin' : 'Korisnik'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                    {new Date(user.created_at).toLocaleDateString('hr-HR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleRoleChange(user.id, 'admin')}
                        disabled={user.role === 'admin' || updating === user.id}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          user.role === 'admin'
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                        } ${updating === user.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {updating === user.id ? 'Ažuriranje...' : 'Postavi kao Admin'}
                      </button>
                      <button
                        onClick={() => handleRoleChange(user.id, 'user')}
                        disabled={user.role === 'user' || updating === user.id}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          user.role === 'user'
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        } ${updating === user.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {updating === user.id ? 'Ažuriranje...' : 'Postavi kao Korisnik'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

