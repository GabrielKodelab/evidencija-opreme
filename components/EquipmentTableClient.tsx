'use client'

import { useState, useMemo, useEffect, useCallback, useRef, useTransition } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  ColumnFiltersState,
  SortingState,
  ColumnSizingState,
  PaginationState,
  type FilterFn,
} from '@tanstack/react-table'
import { Equipment } from '@/types/equipment'
import { useTableColumns } from './table/useTableColumns'
import { AddEquipmentForm } from './table/AddEquipmentForm'
import { updateEquipment, deleteEquipment, addEquipment } from '@/app/actions/equipment'
import { signOut } from '@/app/actions/auth'
// Preferences now loaded via API route for better performance
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { UserRole } from '@/app/actions/auth'
import { ProfileDropdown } from './ProfileDropdown'
import { equipmentCache } from '@/lib/equipment-cache'

interface EquipmentTableClientProps {
  initialData: Equipment[]
  userRole: UserRole | null
  userEmail: string | null
}

// Searchable fields - defined once for performance
const SEARCHABLE_FIELDS: (keyof Equipment)[] = [
  'vrsta',
  'sifra',
  'naziv_modela',
  'ime_racunala',
  'korisnik',
  'mjesto',
  'soba',
  'lokacija',
  'nula',
  'ip_adresa',
  'vnc',
  'biljeske',
  'narudzba',
]

// Optimized global filter function
const globalFilterFn: FilterFn<Equipment> = (row, columnId, filterValue: string) => {
  if (!filterValue) return true
  
  const search = filterValue.toLowerCase()
  
  // Check if any field contains the search term
  for (const field of SEARCHABLE_FIELDS) {
    const value = row.original[field]
    if (value != null && String(value).toLowerCase().includes(search)) {
      return true
    }
  }
  
  return false
}

// Default visible columns: first 3 columns (vrsta, sifra, naziv_modela) + actions
const getDefaultColumnVisibility = (isAdmin: boolean): Record<string, boolean> => {
  const defaultVisibility: Record<string, boolean> = {
    vrsta: true,
    sifra: true,
    naziv_modela: true,
    actions: true, // Always show actions column
  }
  
  // Hide all other columns by default
  const allColumns = [
    'ime_racunala',
    'korisnik',
    'mjesto',
    'soba',
    'lokacija',
    'nula',
    'datum',
    'ip_adresa',
    'vnc',
    'biljeske',
    'narudzba',
  ]
  
  allColumns.forEach(col => {
    defaultVisibility[col] = false
  })
  
  return defaultVisibility
}

export default function EquipmentTableClient({ initialData, userRole, userEmail }: EquipmentTableClientProps) {
  const router = useRouter()
  const isAdmin = userRole === 'admin'
  const [isPending, startTransition] = useTransition()
  // Maintain local state for data to preserve pagination on updates
  const [data, setData] = useState<Equipment[]>(initialData)
  const hasLocalUpdates = useRef(false)
  const lastInitialDataLength = useRef(initialData.length)
  
  // Update local data when initialData changes, but ONLY on mount
  // After mount, we never sync from initialData to preserve pagination during edits
  const isMountedRef = useRef(false)
  
  useEffect(() => {
    // Only sync on initial mount - server component provides fresh data
    if (!isMountedRef.current) {
      setData(initialData)
      lastInitialDataLength.current = initialData.length
      isMountedRef.current = true
      // Store initial data in cache immediately
      equipmentCache.set('equipment-list', initialData)
      // Also cache each individual item for instant detail page loads
      initialData.forEach(item => {
        equipmentCache.set(`equipment-${item.id}`, item)
      })
    }
    // After mount, we never sync from initialData - all updates go through local state
    // This preserves pagination when editing cells
  }, []) // Empty deps - only run on mount
  
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({})
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() => 
    getDefaultColumnVisibility(isAdmin)
  )
  const [rowHeights, setRowHeights] = useState<Record<string, number>>({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [showColumnMenu, setShowColumnMenu] = useState(false)
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null)
  const [editValue, setEditValue] = useState<string>('')
  const [isAddingRow, setIsAddingRow] = useState(false)
  const [newRow, setNewRow] = useState<Partial<Equipment>>({})
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)

  // Queue for batching rapid updates to the same item
  const updateQueueRef = useRef<Map<string, { data: Partial<Equipment>, timeout: NodeJS.Timeout | null }>>(new Map())
  
  const handleUpdate = useCallback(async (id: string, updateData: Partial<Equipment>) => {
    try {
      // Mark that we're making a local update
      hasLocalUpdates.current = true
      
      // Get current pagination before update
      const savedPagination = { ...pagination }
      
      // Optimistic update - update local state immediately
      let optimisticData: Equipment | null = null
      setData((prevData) => {
        const updated = prevData.map((item) => {
          if (item.id === id) {
            optimisticData = { ...item, ...updateData, updated_at: new Date().toISOString() }
            return optimisticData
          }
          return item
        })
        // Immediately restore pagination after data update
        requestAnimationFrame(() => {
          setPagination(savedPagination)
        })
        return updated
      })
      
      // Clear existing timeout for this item
      const existing = updateQueueRef.current.get(id)
      if (existing?.timeout) {
        clearTimeout(existing.timeout)
      }
      
      // Merge with any pending updates for this item
      const pending = updateQueueRef.current.get(id)
      const mergedData = pending ? { ...pending.data, ...updateData } : updateData
      
      // Set up a debounced server update (batch rapid edits)
      const timeout = setTimeout(() => {
        updateQueueRef.current.delete(id)
        
      // Update in the database in a transition for better UX
      startTransition(async () => {
        try {
          const updated = await updateEquipment(id, mergedData)
          // Update with server response to ensure consistency
          setData((prevData) => 
            prevData.map((item) => item.id === id ? updated : item)
          )
          // Update cache
          equipmentCache.updateItem(id, updated)
          } catch (err: any) {
            // Revert optimistic update on error
            if (optimisticData) {
              setData((prevData) => 
                prevData.map((item) => item.id === id ? { ...item, ...mergedData } : item)
              )
            }
            hasLocalUpdates.current = false
            alert(`Greška pri ažuriranju opreme: ${err.message}`)
          }
        })
      }, 800) // Batch updates within 800ms
      
      updateQueueRef.current.set(id, { data: mergedData, timeout })
    } catch (err: any) {
      hasLocalUpdates.current = false
      alert(`Greška pri ažuriranju opreme: ${err.message}`)
    }
  }, [pagination, startTransition])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Jeste li sigurni da želite obrisati ovu opremu?')) return
    
    // Optimistic update - remove from UI immediately
    const deletedItem = data.find(item => item.id === id)
    hasLocalUpdates.current = true
    lastInitialDataLength.current -= 1
    setData((prevData) => prevData.filter((item) => item.id !== id))
    
    // Delete from database in a transition
    startTransition(async () => {
      try {
        await deleteEquipment(id)
        // Update cache
        equipmentCache.deleteItem(id)
      } catch (err: any) {
        // Revert optimistic update on error
        if (deletedItem) {
          setData((prevData) => [...prevData, deletedItem].sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          ))
          lastInitialDataLength.current += 1
        }
        hasLocalUpdates.current = false
        alert(`Greška pri brisanju opreme: ${err.message}`)
      }
    })
  }, [data, startTransition])

  const handleAdd = useCallback(async (newEquipment: Omit<Equipment, 'id' | 'created_at' | 'updated_at'>) => {
    // Create optimistic equipment item
    const optimisticEquipment: Equipment = {
      ...newEquipment,
      id: `temp-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as Equipment
    
    // Optimistic update - add to UI immediately
    hasLocalUpdates.current = true
    lastInitialDataLength.current += 1
    setData((prevData) => [optimisticEquipment, ...prevData])
    
    // Add to database in a transition
    startTransition(async () => {
      try {
        const added = await addEquipment(newEquipment)
        // Replace optimistic item with real one
        setData((prevData) => 
          prevData.map((item) => item.id === optimisticEquipment.id ? added : item)
        )
        // Update cache
        equipmentCache.addItem(added)
        equipmentCache.set(`equipment-${added.id}`, added)
      } catch (err: any) {
        // Revert optimistic update on error
        setData((prevData) => prevData.filter((item) => item.id !== optimisticEquipment.id))
        lastInitialDataLength.current -= 1
        hasLocalUpdates.current = false
        alert(`Greška pri dodavanju opreme: ${err.message}`)
      }
    })
  }, [startTransition])

  const handleViewDetails = useCallback((id: string) => {
    // Use startTransition for instant navigation
    // This makes the navigation feel instant even if data is still loading
    startTransition(() => {
      router.push(`/equipment/${id}`)
    })
  }, [router, startTransition])

  // Load user preferences on mount using API route (non-blocking, faster than server action)
  useEffect(() => {
    let cancelled = false
    
    const loadPreferences = async () => {
      try {
        const response = await fetch('/api/preferences')
        if (!response.ok) {
          throw new Error('Failed to load preferences')
        }
        const data = await response.json()
        
        if (!cancelled && data?.column_visibility && Object.keys(data.column_visibility).length > 0) {
          // Ensure actions column is always visible
          setColumnVisibility({ ...data.column_visibility, actions: true })
        }
      } catch (err) {
        // Silently fail - use defaults
        if (process.env.NODE_ENV === 'development') {
          console.error('Failed to load preferences:', err)
        }
      } finally {
        if (!cancelled) {
          setPreferencesLoaded(true)
        }
      }
    }
    
    // Load preferences in background, don't block render
    loadPreferences()
    
    return () => {
      cancelled = true
    }
  }, [])

  // Save preferences when column visibility changes (debounced, non-blocking)
  // Use a ref to track if we should save (only save on user interaction, not programmatic changes)
  const shouldSavePreferencesRef = useRef(false)
  
  useEffect(() => {
    if (!preferencesLoaded) return
    // Mark that we should save when visibility changes
    shouldSavePreferencesRef.current = true

    const timeoutId = setTimeout(async () => {
      // Only save if flag is still true (prevents saving on initial load)
      if (!shouldSavePreferencesRef.current) return
      
      try {
        // Use API route instead of server action (faster, no RSC overhead)
        // Fire and forget - don't block UI
        fetch('/api/preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ column_visibility: { ...columnVisibility, actions: true } }),
        }).catch(() => {
          // Silently fail - preferences will be saved on next change
        }).finally(() => {
          shouldSavePreferencesRef.current = false
        })
      } catch (err) {
        // Silently fail
        if (process.env.NODE_ENV === 'development') {
          console.error('Failed to save preferences:', err)
        }
        shouldSavePreferencesRef.current = false
      }
    }, 3000) // Increased debounce to 3s to significantly reduce requests

    return () => clearTimeout(timeoutId)
  }, [columnVisibility, preferencesLoaded])

  const columns = useTableColumns({
    editingCell,
    editValue,
    onUpdate: handleUpdate,
    onDelete: handleDelete,
    setEditingCell,
    setEditValue,
    isAdmin,
  })

  // useReactTable is a hook and must be called at the top level
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn,
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
    // Prevent pagination reset when data changes
    autoResetPageIndex: false,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnSizingChange: setColumnSizing,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    state: {
      sorting,
      columnFilters,
      columnSizing,
      columnVisibility,
      globalFilter,
      pagination,
    },
  })

  // Prefetch detail pages for visible rows (optimized to reduce re-runs)
  const visibleRowIdsRef = useRef<Set<string>>(new Set())
  
  useEffect(() => {
    // Only prefetch if data actually changed, not on every render
    const currentRowIds = new Set(data.slice(0, pagination.pageSize).map(item => item.id))
    const hasChanged = currentRowIds.size !== visibleRowIdsRef.current.size || 
      Array.from(currentRowIds).some(id => !visibleRowIdsRef.current.has(id))
    
    if (hasChanged) {
      visibleRowIdsRef.current = currentRowIds
      // Defer prefetching to not block render
      const timeoutId = setTimeout(() => {
        currentRowIds.forEach((id) => {
          router.prefetch(`/equipment/${id}`)
        })
      }, 200) // Slightly longer delay to batch prefetches
      
      return () => clearTimeout(timeoutId)
    }
  }, [data, router, pagination.pageSize])

  const handleAddRow = useCallback(async () => {
    await handleAdd({
      vrsta: newRow.vrsta || null,
      sifra: newRow.sifra || null,
      naziv_modela: newRow.naziv_modela || null,
      ime_racunala: newRow.ime_racunala || null,
      korisnik: newRow.korisnik || null,
      mjesto: newRow.mjesto || null,
      soba: newRow.soba || null,
      lokacija: newRow.lokacija || null,
      nula: newRow.nula || null,
      datum: newRow.datum || null,
      ip_adresa: newRow.ip_adresa || null,
      vnc: newRow.vnc || null,
      biljeske: newRow.biljeske || null,
      narudzba: newRow.narudzba || null,
    })
    setNewRow({})
    setIsAddingRow(false)
  }, [handleAdd, newRow])

  const handleLogout = useCallback(async () => {
    try {
      await signOut()
      // redirect() throws NEXT_REDIRECT which is expected, don't catch it
    } catch (err: any) {
      // Only show error if it's not a redirect
      if (err.message !== 'NEXT_REDIRECT' && !err.digest?.includes('NEXT_REDIRECT')) {
        alert(`Greška pri odjavi: ${err.message}`)
      }
    }
  }, [])

  const handleToggleAddRow = useCallback(() => {
    if (editingCell) {
      setEditingCell(null)
      setEditValue('')
    }
    setIsAddingRow((prev) => !prev)
  }, [editingCell])

  const handleCancelAddRow = useCallback(() => {
    if (editingCell) {
      setEditingCell(null)
      setEditValue('')
    }
    setIsAddingRow(false)
    setNewRow({})
  }, [editingCell])

  const handleToggleColumnMenu = useCallback(() => {
    setShowColumnMenu((prev) => !prev)
  }, [])

  const handleCloseColumnMenu = useCallback(() => {
    setShowColumnMenu(false)
  }, [])

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold text-slate-900 mb-1">Evidencija opreme</h1>
              {isPending && (
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" title="Ažuriranje..."></div>
              )}
            </div>
            <p className="text-slate-500 text-sm">Upravljanje i praćenje IT opreme</p>
          </div>
          <div className="flex items-center gap-3">
            {userEmail && userRole && (
              <ProfileDropdown
                userEmail={userEmail}
                userRole={userRole}
                onLogout={handleLogout}
              />
            )}
            {isAdmin && (
              <button
                onClick={handleToggleAddRow}
                className={`px-5 py-2.5 rounded-lg font-medium transition-all duration-200 shadow-sm ${
                  isAddingRow
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200'
                }`}
              >
                {isAddingRow ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Odustani
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Dodaj opremu
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add Equipment Form */}
      {isAddingRow && isAdmin && (
        <AddEquipmentForm
          newRow={newRow}
          setNewRow={setNewRow}
          onSave={handleAddRow}
          onCancel={handleCancelAddRow}
        />
      )}

      {/* Search Bar and Column Visibility */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Pretraži opremu..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="block w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="relative">
            <button
              onClick={handleToggleColumnMenu}
              className="px-4 py-2.5 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700 font-medium flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
              Stupci
            </button>
            {showColumnMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={handleCloseColumnMenu}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-20">
                  <div className="px-4 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">
                    Prikaži stupce
                  </div>
                  {table.getAllColumns()
                    .filter((column) => column.getCanHide())
                    .map((column) => (
                      <label
                        key={column.id}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={column.getIsVisible()}
                          onChange={(e) => column.toggleVisibility(e.target.checked)}
                          className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700">
                          {typeof column.columnDef.header === 'string'
                            ? column.columnDef.header
                            : column.id}
                        </span>
                      </label>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full">
            <thead className="bg-slate-50 border-b-2 border-slate-300">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-8 py-6 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider border-r border-slate-200 last:border-r-0 relative"
                      style={{ width: header.getSize(), minWidth: header.getSize(), maxWidth: header.getSize() }}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className="flex items-center gap-2 cursor-pointer select-none hover:text-slate-900 transition-colors"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span className="text-slate-400">
                            {{
                              asc: '↑',
                              desc: '↓',
                            }[header.column.getIsSorted() as string] ?? '↕'}
                          </span>
                        </div>
                      )}
                      {header.column.getCanResize() && (
                        <div
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          className={`absolute right-0 top-0 h-full w-1 bg-transparent hover:bg-blue-500 cursor-col-resize select-none touch-none transition-colors z-10 ${
                            header.column.getIsResizing() ? 'bg-blue-500' : ''
                          }`}
                          style={{
                            userSelect: 'none',
                            touchAction: 'none',
                          }}
                        />
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={table.getAllColumns().length} className="px-6 py-12 text-center border-r border-slate-200 last:border-r-0">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                        />
                      </svg>
                      <p className="text-slate-500 font-medium">Nema pronađene opreme</p>
                      <p className="text-slate-400 text-sm mt-1">Dodajte svoju prvu opremu za početak</p>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr 
                    key={row.id} 
                    className="hover:bg-slate-50 transition-colors border-b border-slate-200"
                    style={{ 
                      height: rowHeights[row.id] ? `${rowHeights[row.id]}px` : 'auto',
                      minHeight: rowHeights[row.id] ? `${rowHeights[row.id]}px` : '80px',
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-8 py-6 text-sm text-slate-700 border-r border-slate-200 last:border-r-0 align-top relative"
                        style={{ 
                          width: cell.column.getSize(), 
                          minWidth: cell.column.getSize(), 
                          maxWidth: cell.column.getSize(),
                          verticalAlign: 'top',
                          minHeight: '80px',
                        }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        {/* Column resize handle on right edge of every cell */}
                        {cell.column.getCanResize() && (
                          <div
                            onMouseDown={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              const header = table.getHeaderGroups()[0]?.headers.find(h => h.id === cell.column.id)
                              if (header) {
                                header.getResizeHandler()(e as any)
                              }
                            }}
                            className={`absolute right-0 top-0 h-full w-1 bg-transparent hover:bg-blue-500 cursor-col-resize select-none touch-none transition-colors z-10 ${
                              cell.column.getIsResizing() ? 'bg-blue-500' : ''
                            }`}
                            style={{
                              userSelect: 'none',
                              touchAction: 'none',
                            }}
                          />
                        )}
                        {/* Row resize handle on bottom edge of every cell */}
                        <div
                          onMouseDown={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            const startY = e.clientY
                            const rowElement = e.currentTarget.closest('tr') as HTMLTableRowElement
                            const startHeight = rowElement ? rowElement.offsetHeight : (rowHeights[row.id] || 0)
                            
                            const handleMouseMove = (moveEvent: MouseEvent) => {
                              const diff = moveEvent.clientY - startY
                              const newHeight = Math.max(20, startHeight + diff)
                              setRowHeights(prev => ({ ...prev, [row.id]: newHeight }))
                            }
                            
                            const handleMouseUp = () => {
                              document.removeEventListener('mousemove', handleMouseMove)
                              document.removeEventListener('mouseup', handleMouseUp)
                              document.body.style.cursor = ''
                              document.body.style.userSelect = ''
                            }
                            
                            document.addEventListener('mousemove', handleMouseMove)
                            document.addEventListener('mouseup', handleMouseUp)
                            document.body.style.cursor = 'row-resize'
                            document.body.style.userSelect = 'none'
                          }}
                          className="absolute bottom-0 left-0 right-0 h-1 bg-transparent hover:bg-blue-500 cursor-row-resize select-none touch-none transition-colors z-10"
                          style={{
                            userSelect: 'none',
                            touchAction: 'none',
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={table.getAllColumns().length} className="px-0 py-0 h-0">
                  <div className="border-t-2 border-slate-300 mt-4"></div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-2 border border-slate-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              {'<<'}
            </button>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-2 border border-slate-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              {'<'}
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-2 border border-slate-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              {'>'}
            </button>
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="px-3 py-2 border border-slate-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              {'>>'}
            </button>
          </div>
          <span className="text-sm text-slate-600 font-medium">
            Stranica <span className="font-semibold text-slate-900">
              {table.getPageCount() === 0 ? 0 : table.getState().pagination.pageIndex + 1}
            </span> od{' '}
            <span className="font-semibold text-slate-900">{table.getPageCount()}</span>
          </span>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600 font-medium">Prikaži:</label>
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => {
                table.setPageSize(Number(e.target.value))
              }}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-slate-700"
            >
              {[10, 20, 30, 40, 50].map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  {pageSize}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

