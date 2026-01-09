'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { UserRole } from '@/app/actions/auth'

interface ProfileDropdownProps {
  userEmail: string
  userRole: UserRole
  onLogout: () => void
}

export function ProfileDropdown({ userEmail, userRole, onLogout }: ProfileDropdownProps) {
  const [showMenu, setShowMenu] = useState(false)
  const isAdmin = userRole === 'admin'

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (showMenu && !target.closest('.profile-dropdown')) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMenu])

  return (
    <div className="relative profile-dropdown">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg px-3 py-1.5 transition-colors"
      >
        <span className="font-medium">{userEmail}</span>
        {isAdmin ? (
          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
            Admin
          </span>
        ) : (
          <span className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-semibold">
            Korisnik
          </span>
        )}
        <svg
          className={`w-4 h-4 transition-transform ${showMenu ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {showMenu && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-50">
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setShowMenu(false)}
              className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Upravljanje korisnicima
            </Link>
          )}
          <button
            onClick={() => {
              setShowMenu(false)
              onLogout()
            }}
            className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Odjavi se
          </button>
        </div>
      )}
    </div>
  )
}
