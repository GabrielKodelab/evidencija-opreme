'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUser, deleteProfile, UserProfile } from '@/app/actions/auth'

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<{ user: any; profile: UserProfile | null } | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    async function fetchUser() {
      try {
        const currentUser = await getCurrentUser()
        if (!currentUser) {
          router.push('/login')
          return
        }
        setUser(currentUser)
      } catch (err: any) {
        setError(err.message || 'Greška pri učitavanju profila')
      } finally {
        setLoading(false)
      }
    }
    fetchUser()
  }, [router])

  const handleDeleteProfile = async () => {
    setDeleting(true)
    setError('')
    
    try {
      await deleteProfile()
      // deleteProfile will redirect, but just in case:
      router.push('/login')
    } catch (err: any) {
      setError(err.message || 'Greška pri brisanju profila')
      setDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Učitavanje...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const profile = user.profile
  const userEmail = profile?.email || user.user?.email || 'N/A'
  const userRole = profile?.role || 'user'
  const createdAt = user.user?.created_at ? new Date(user.user.created_at).toLocaleDateString('hr-HR') : 'N/A'

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-1">Moj profil</h1>
              <p className="text-slate-500 text-sm">Upravljajte svojim računom</p>
            </div>
            <Link
              href="/"
              prefetch={true}
              className="px-4 py-2 text-sm text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors font-medium"
            >
              ← Natrag
            </Link>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* User Information */}
            <div className="border-b border-slate-200 pb-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Informacije o računu</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <p className="text-slate-900">{userEmail}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Uloga</label>
                  <div className="flex items-center gap-2">
                    {userRole === 'admin' ? (
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm font-semibold">
                        Administrator
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-slate-200 text-slate-700 rounded text-sm font-semibold">
                        Korisnik
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Datum registracije</label>
                  <p className="text-slate-900">{createdAt}</p>
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="border-t border-red-200 pt-6">
              <p className="text-sm text-slate-600 mb-4">
                Brisanje vašeg računa je trajna akcija koja se ne može poništiti. Svi vaši podaci će biti obrisani.
              </p>
              
              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors text-sm"
                >
                  Obriši račun
                </button>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-4">
                  <p className="text-sm text-red-900 font-medium">
                    Jeste li sigurni da želite obrisati svoj račun? Ova akcija je trajna i ne može se poništiti.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={handleDeleteProfile}
                      disabled={deleting}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deleting ? 'Brisanje...' : 'Da, obriši račun'}
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false)
                        setError('')
                      }}
                      disabled={deleting}
                      className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Odustani
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
