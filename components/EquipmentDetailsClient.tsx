'use client'

import React, { useState, useEffect, useRef, useCallback, useTransition } from 'react'
import { Equipment } from '@/types/equipment'
import { UserRole } from '@/app/actions/auth'
import { updateEquipment } from '@/app/actions/equipment'
import { BackButton } from './BackButton'
import { PrefetchHome } from './PrefetchHome'
import { useRouter } from 'next/navigation'
import { formatDate, formatDateTime } from '@/lib/date-utils'
import { equipmentCache } from '@/lib/equipment-cache'
import { isValidIPAddress, IP_VALIDATION_ERROR } from '@/lib/validation'
import { getFieldConfig, EQUIPMENT_FIELD_CONFIGS } from '@/lib/equipment-fields'
// Removed client-side cache - server components handle caching better

interface DetailRowProps {
  label: string
  value: string | null
  isEditing?: boolean
  field?: keyof Equipment
  editValue?: string
  onEditChange?: (value: string) => void
  maxLength?: number
  fieldType?: 'text' | 'date' | 'ip'
}

function DetailRow({ 
  label, 
  value, 
  isEditing = false, 
  field,
  editValue = '',
  onEditChange,
  maxLength,
  fieldType = 'text'
}: DetailRowProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [ipError, setIpError] = useState<string>('')

  useEffect(() => {
    if (isEditing && fieldType === 'text' && textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`
    }
  }, [isEditing, editValue, fieldType])

  const handleIPChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    if (onEditChange) {
      onEditChange(newValue)
      if (newValue && !isValidIPAddress(newValue)) {
        setIpError(IP_VALIDATION_ERROR)
      } else {
        setIpError('')
      }
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 border-b border-slate-200 last:border-b-0">
      <div className="font-semibold text-slate-700">{label}:</div>
      <div className="md:col-span-2">
        {isEditing ? (
          <div>
            {fieldType === 'date' ? (
              <input
                ref={inputRef}
                type="date"
                value={editValue || ''}
                onChange={(e) => onEditChange?.(e.target.value || '')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            ) : fieldType === 'ip' ? (
              <div>
                <input
                  ref={inputRef}
                  type="text"
                  value={editValue || ''}
                  onChange={handleIPChange}
                  maxLength={15}
                  placeholder="npr. 192.168.1.1"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                    ipError ? 'border-red-300 focus:ring-red-500' : 'border-slate-300'
                  }`}
                />
                {ipError && (
                  <p className="mt-1 text-xs text-red-600">{ipError}</p>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={editValue || ''}
                onChange={(e) => onEditChange?.(e.target.value)}
                maxLength={maxLength}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none overflow-hidden min-h-[38px] max-h-[100px]"
                rows={1}
              />
            )}
            {maxLength && fieldType === 'text' && (
              <span className="text-xs text-slate-500 mt-1 block">
                {(editValue || '').length}/{maxLength}
              </span>
            )}
          </div>
        ) : (
          <div className="text-slate-900">{value || 'N/A'}</div>
        )}
      </div>
    </div>
  )
}

interface EquipmentDetailsClientProps {
  id: string
  initialData?: Equipment | null
  userRole?: UserRole | null
}

export function EquipmentDetailsClient({ id, initialData, userRole }: EquipmentDetailsClientProps) {
  const router = useRouter()
  const isAdmin = userRole === 'admin'
  const [isPending, startTransition] = useTransition()
  const [equipment, setEquipment] = useState<Equipment | null>(initialData || null)
  const [editingData, setEditingData] = useState<Partial<Equipment>>({})
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // First, check cache for instant display
    const cached = equipmentCache.get(`equipment-${id}`) as Equipment | undefined
    if (cached) {
      setEquipment(cached)
      setLoading(false)
    } else if (initialData) {
      // If we have initial data from server (prefetched), use it immediately
      setEquipment(initialData)
      equipmentCache.set(`equipment-${id}`, initialData)
      setLoading(false)
      return
    }

    // Otherwise fetch using API route (faster than server action for client-side)
    const fetchEquipment = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/equipment/${id}`)
        if (!response.ok) {
          throw new Error('Equipment not found')
        }
        const data = await response.json()
        setEquipment(data)
        equipmentCache.set(`equipment-${id}`, data)
      } catch (err: any) {
        setError(err.message || 'Failed to load equipment')
      } finally {
        setLoading(false)
      }
    }

    // Only fetch if we don't have cached or initial data
    if (!cached && !initialData) {
      fetchEquipment()
    }
  }, [id, initialData])

  const handleEdit = useCallback(() => {
    if (equipment) {
      setEditingData({
        vrsta: equipment.vrsta || '',
        sifra: equipment.sifra || '',
        naziv_modela: equipment.naziv_modela || '',
        ime_racunala: equipment.ime_racunala || '',
        korisnik: equipment.korisnik || '',
        mjesto: equipment.mjesto || '',
        soba: equipment.soba || '',
        lokacija: equipment.lokacija || '',
        nula: equipment.nula || '',
        datum: equipment.datum || '',
        ip_adresa: equipment.ip_adresa || '',
        vnc: equipment.vnc || '',
        biljeske: equipment.biljeske || '',
        narudzba: equipment.narudzba || '',
      })
      setIsEditing(true)
    }
  }, [equipment])

  const handleCancel = useCallback(() => {
    setEditingData({})
    setIsEditing(false)
  }, [])

  const handleSave = useCallback(async () => {
    if (!equipment) return

    // Validate IP address if provided
    if (editingData.ip_adresa && !isValidIPAddress(editingData.ip_adresa)) {
      alert(IP_VALIDATION_ERROR)
      return
    }

    const updateData: Partial<Equipment> = {}
    
    // Only include changed fields
    Object.keys(editingData).forEach((key) => {
      const field = key as keyof Equipment
      if (editingData[field] !== equipment[field]) {
        updateData[field] = editingData[field] as any
      }
    })

    if (Object.keys(updateData).length === 0) {
      setIsEditing(false)
      return
    }

    // Optimistic update - update UI immediately
    const previousEquipment = equipment
    setEquipment((prev) => prev ? { ...prev, ...updateData, updated_at: new Date().toISOString() } : null)
    setIsEditing(false)
    setEditingData({})
    setSaving(true)

    // Save to database in a transition
      startTransition(async () => {
        try {
          const updated = await updateEquipment(equipment.id, updateData)
          // Update with server response to ensure consistency
          setEquipment((prev) => prev ? { ...prev, ...updateData, updated_at: updated.updated_at } : null)
          // Update cache
          equipmentCache.updateItem(equipment.id, updated)
        } catch (err: any) {
        // Revert optimistic update on error
        setEquipment(previousEquipment)
        setIsEditing(true)
        setEditingData(updateData)
        alert(`Greška pri ažuriranju opreme: ${err.message}`)
      } finally {
        setSaving(false)
      }
    })
  }, [equipment, editingData, startTransition])

  const handleFieldChange = useCallback((field: keyof Equipment, value: string) => {
    setEditingData((prev) => ({ ...prev, [field]: value || null }))
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-6">
              <div className="h-8 bg-blue-500/50 rounded w-64 mb-2"></div>
              <div className="h-4 bg-blue-500/50 rounded w-96"></div>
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

  if (error || !equipment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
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
            <h2 className="text-xl font-bold text-red-900">Oprema nije pronađena</h2>
          </div>
          <p className="text-red-700 mb-4">Oprema s ID-om {id} ne postoji.</p>
          <BackButton
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Natrag na popis
          </BackButton>
        </div>
      </div>
    )
  }

  return (
    <>
      <PrefetchHome />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-white mb-2">Detalji opreme</h1>
                </div>
                <div className="flex items-center gap-2">
                  {isAdmin && !isEditing && (
                    <button
                      onClick={handleEdit}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors backdrop-blur-sm"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Uredi
                    </button>
                  )}
                  {isAdmin && isEditing && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCancel}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors backdrop-blur-sm disabled:opacity-50"
                      >
                        Odustani
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors disabled:opacity-50"
                      >
                        {saving ? 'Spremanje...' : 'Spremi'}
                      </button>
                    </div>
                  )}
                  <BackButton
                    href="/"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors backdrop-blur-sm"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Natrag
                  </BackButton>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="space-y-2">
                {EQUIPMENT_FIELD_CONFIGS.map((config) => {
                  const value = equipment[config.key]
                  const editValue = (editingData[config.key] as string) || ''
                  
                  return (
                    <DetailRow
                      key={config.key}
                      label={config.label}
                      value={isEditing ? null : (value as string | null)}
                      isEditing={isEditing}
                      field={config.key}
                      editValue={editValue}
                      onEditChange={(val) => handleFieldChange(config.key, val)}
                      maxLength={config.maxLength}
                      fieldType={config.fieldType}
                    />
                  )
                })}
                <DetailRow label="Kreirano" value={formatDateTime(equipment.created_at)} />
                <DetailRow label="Ažurirano" value={formatDateTime(equipment.updated_at)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
