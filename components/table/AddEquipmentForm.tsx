'use client'

import React, { useCallback, useRef, useEffect } from 'react'
import { Equipment } from '@/types/equipment'
import { isValidIPAddress, IP_VALIDATION_ERROR } from '@/lib/validation'
import { EQUIPMENT_FIELD_CONFIGS, getFieldConfig } from '@/lib/equipment-fields'

interface AddEquipmentFormProps {
  newRow: Partial<Equipment>
  setNewRow: React.Dispatch<React.SetStateAction<Partial<Equipment>>>
  onSave: () => Promise<void>
  onCancel: () => void
}

interface TextFieldProps {
  label: string
  field: keyof Equipment
  placeholder?: string
  value: string
  onChange: (value: string) => void
  maxLength?: number
}

const TextField = ({ label, field, placeholder, value, onChange, maxLength }: TextFieldProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const cursorPositionRef = useRef<number | null>(null)

  useEffect(() => {
    // Restore cursor position after re-render
    if (cursorPositionRef.current !== null && textareaRef.current) {
      const pos = cursorPositionRef.current
      textareaRef.current.setSelectionRange(pos, pos)
      cursorPositionRef.current = null
    }
  })

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
        {maxLength && (
          <span className="text-xs text-slate-500 ml-2">
            ({value.length}/{maxLength})
          </span>
        )}
      </label>
      <textarea
        ref={textareaRef}
        placeholder={placeholder || label}
        value={value}
        maxLength={maxLength}
        onChange={(e) => {
          // Save cursor position before state update
          cursorPositionRef.current = e.target.selectionStart
          const newValue = e.target.value
          onChange(newValue)
          
          // Update height - allow expansion up to 300px
          requestAnimationFrame(() => {
            if (textareaRef.current) {
              textareaRef.current.style.height = 'auto'
              textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 300)}px`
            }
          })
        }}
        onKeyDown={(e) => {
          // Prevent browser back navigation when backspace is pressed
          if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.stopPropagation()
            // Don't prevent default - we want backspace to delete text normally
          }
        }}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none overflow-hidden min-h-[38px] max-h-[300px]"
        rows={1}
      />
    </div>
  )
}


interface IPAddressFieldProps {
  label: string
  field: keyof Equipment
  placeholder?: string
  value: string
  onChange: (value: string) => void
}

const IPAddressField = ({ label, field, placeholder, value, onChange }: IPAddressFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = React.useState<string>('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    onChange(newValue)
    
    // Validate IP address
    if (newValue && !isValidIPAddress(newValue)) {
      setError(IP_VALIDATION_ERROR)
    } else {
      setError('')
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder || label}
        value={value}
        onChange={handleChange}
        onKeyDown={(e) => {
          // Prevent browser back navigation when backspace is pressed
          if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.stopPropagation()
          }
        }}
        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-slate-300'
        }`}
        maxLength={15} // IPv4 addresses are max 15 characters (xxx.xxx.xxx.xxx)
      />
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

export const AddEquipmentForm = React.memo(function AddEquipmentForm({ newRow, setNewRow, onSave, onCancel }: AddEquipmentFormProps) {
  const handleTextareaChange = useCallback((field: keyof Equipment, value: string) => {
    setNewRow((prev) => ({ ...prev, [field]: value }))
  }, [setNewRow])

  const renderField = (config: typeof EQUIPMENT_FIELD_CONFIGS[0]) => {
    const value = (newRow[config.key] as string) || ''
    const onChange = (val: string) => handleTextareaChange(config.key, val)

    if (config.fieldType === 'date') {
      return (
        <div key={config.key}>
          <label className="block text-sm font-medium text-slate-700 mb-1">{config.label}</label>
          <input
            type="date"
            value={value}
            onChange={(e) => setNewRow((prev) => ({ ...prev, [config.key]: e.target.value || null }))}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.stopPropagation()
              }
            }}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
      )
    }

    if (config.fieldType === 'ip') {
      return (
        <IPAddressField
          key={config.key}
          label={config.label}
          field={config.key}
          placeholder={config.placeholder}
          value={value}
          onChange={onChange}
        />
      )
    }

    return (
      <TextField
        key={config.key}
        label={config.label}
        field={config.key}
        placeholder={config.placeholder}
        value={value}
        onChange={onChange}
        maxLength={config.maxLength}
      />
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Dodaj novu opremu</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {EQUIPMENT_FIELD_CONFIGS.map(renderField)}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-5 py-2.5 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-all duration-200"
        >
          Odustani
        </button>
        <button
          onClick={onSave}
          className="px-5 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-all duration-200 shadow-sm shadow-green-200"
        >
          Spremi opremu
        </button>
      </div>
    </div>
  )
})

