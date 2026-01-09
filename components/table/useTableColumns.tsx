'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ColumnDef } from '@tanstack/react-table'
import { Equipment } from '@/types/equipment'
import { EditableTextCell, EditableDateCell } from './EditableCell'
import { EQUIPMENT_FIELD_CONFIGS, getFieldConfig, getFieldMaxLength, getFieldType } from '@/lib/equipment-fields'

interface UseTableColumnsProps {
  editingCell: { rowId: string; columnId: string } | null
  editValue: string
  onUpdate: (id: string, data: Partial<Equipment>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  setEditingCell: (cell: { rowId: string; columnId: string } | null) => void
  setEditValue: (value: string) => void
  isAdmin: boolean
  onViewDetails?: (id: string) => void
}

export function useTableColumns({
  editingCell,
  editValue,
  onUpdate,
  onDelete,
  setEditingCell,
  setEditValue,
  isAdmin,
  onViewDetails,
}: UseTableColumnsProps) {
  const router = useRouter()
  
  // Optimized hover-triggered prefetch per Next.js best practices
  // Since we have loading.js, Next.js will prefetch the shell automatically
  // We just need to trigger prefetch on hover for better UX
  const handleMouseEnter = (id: string) => {
    router.prefetch(`/equipment/${id}`)
  }
  // Helper to create editable text column
  const createTextColumn = (
    accessorKey: keyof Equipment, 
    header: string, 
    placeholder?: string, 
    size: number = 150,
    maxLength?: number,
    fieldType: 'text' | 'ip' = 'text'
  ): ColumnDef<Equipment> => ({
    accessorKey,
    header,
    size,
    minSize: 50,
    maxSize: 800,
    enableResizing: true,
    enableHiding: true,
    cell: ({ row, column }: any) => {
      const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id
      const value = row.getValue(column.id) as string | null

      return (
        <EditableTextCell
          value={value}
          isEditing={isEditing}
          editValue={editValue}
          placeholder={placeholder}
          maxLength={maxLength}
          fieldType={fieldType}
          onEdit={(val) => {
            if (isAdmin) {
              setEditingCell({ rowId: row.id, columnId: column.id })
              setEditValue(val)
            }
          }}
          onSave={async (val) => {
            if (isAdmin) {
              await onUpdate(row.original.id, { [column.id]: val })
              setEditingCell(null)
            }
          }}
          onCancel={() => setEditingCell(null)}
          readOnly={!isAdmin}
        />
      )
    },
  })

  // Helper to create editable date column
  const createDateColumn = (accessorKey: keyof Equipment, header: string, size: number = 150): ColumnDef<Equipment> => ({
    accessorKey,
    header,
    size,
    minSize: 50,
    maxSize: 800,
    enableResizing: true,
    enableHiding: true,
    cell: ({ row, column }: any) => {
      const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id
      const value = row.getValue(column.id) as string | null

      return (
        <EditableDateCell
          value={value}
          isEditing={isEditing}
          editValue={editValue}
          onEdit={(val) => {
            if (isAdmin) {
              setEditingCell({ rowId: row.id, columnId: column.id })
              setEditValue(val)
            }
          }}
          onSave={async (val) => {
            if (isAdmin) {
              await onUpdate(row.original.id, { [column.id]: val })
              setEditingCell(null)
            }
          }}
          onCancel={() => setEditingCell(null)}
          readOnly={!isAdmin}
        />
      )
    },
  })

  return useMemo<ColumnDef<Equipment>[]>(
    () => [
      ...EQUIPMENT_FIELD_CONFIGS.map((config) => {
        const size = config.maxLength === 500 ? 400 : config.maxLength === 50 ? 200 : 250
        if (config.fieldType === 'date') {
          return createDateColumn(config.key, config.label, size)
        }
        return createTextColumn(
          config.key,
          config.label,
          config.placeholder,
          size,
          config.maxLength,
          config.fieldType
        )
      }),
      {
        id: 'actions',
        header: 'Akcije',
        size: isAdmin ? 250 : 150,
        minSize: isAdmin ? 200 : 100,
        maxSize: isAdmin ? 300 : 200,
        enableResizing: true,
        enableHiding: false,
        cell: ({ row }: any) => (
          <div className="flex items-center gap-2">
            {onViewDetails && (
              <Link
                href={`/equipment/${row.original.id}`}
                onMouseEnter={() => handleMouseEnter(row.original.id)}
                onClick={(e) => {
                  e.preventDefault()
                  onViewDetails(row.original.id)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm font-medium transition-colors border border-blue-200"
                prefetch={null}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                Detalji
              </Link>
            )}
            {isAdmin && (
              <button
                onClick={() => onDelete(row.original.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-sm font-medium transition-colors border border-red-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Obriši
              </button>
            )}
          </div>
        ),
      },
    ],
    [editingCell, editValue, onUpdate, onDelete, setEditingCell, setEditValue, isAdmin, onViewDetails]
  )
}

