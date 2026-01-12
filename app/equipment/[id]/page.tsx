'use client'

import { use } from 'react'
import { EquipmentDetailsClient } from '@/components/EquipmentDetailsClient'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

// Fully client-side page - no server rendering for instant navigation
export default function EquipmentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [userRole, setUserRole] = useState<'admin' | 'user' | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  // Check auth with client-side cache for instant role access
  useEffect(() => {
    const checkAuth = async () => {
      // First check cache for instant role
      const { authCache } = await import('@/lib/auth-cache')
      const cached = authCache.get()
      
      if (cached?.role) {
        setUserRole(cached.role)
        setCheckingAuth(false)
      }
      
      // Then verify with server (non-blocking)
      try {
        const response = await fetch('/api/auth/check', {
          cache: 'default', // Use browser cache
        })
        
        if (!response.ok) {
          authCache.clear()
          router.push('/login')
          return
        }
        
        const data = await response.json()
        setUserRole(data.role || null)
        authCache.set(data.role, data.email)
      } catch (err) {
        // If fetch fails but we have cache, use cache
        if (cached?.role) {
          setUserRole(cached.role)
        } else {
          router.push('/login')
        }
      } finally {
        setCheckingAuth(false)
      }
    }
    
    checkAuth()
  }, [router])

  // Show loading only if checking auth (should be instant from cache)
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-6">
              <div className="h-8 bg-blue-500/50 rounded w-64 mb-2"></div>
            </div>
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 border-b border-slate-200">
                  <div className="h-5 bg-slate-200 rounded w-32"></div>
                  <div className="md:col-span-2 h-5 bg-slate-200 rounded w-48"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Data loads instantly from cache, auth is checked in parallel
  return <EquipmentDetailsClient id={id} initialData={null} userRole={userRole} />
}

