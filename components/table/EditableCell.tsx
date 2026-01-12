'use client'

import React, { useRef, useEffect, useLayoutEffect, useState } from 'react'
import { Equipment } from '@/types/equipment'
import { isValidIPAddress, IP_VALIDATION_ERROR } from '@/lib/validation'

interface EditableTextCellProps {
  value: string | null
  isEditing: boolean
  editValue: string
  placeholder?: string
  onEdit: (value: string) => void
  onSave: (value: string | null) => Promise<void>
  onCancel: () => void
  readOnly?: boolean
  maxLength?: number
  fieldType?: 'text' | 'ip'
}

export function EditableTextCell({
  value,
  isEditing,
  editValue,
  placeholder,
  onEdit,
  onSave,
  onCancel,
  readOnly = false,
  maxLength,
  fieldType = 'text',
}: EditableTextCellProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isSavingRef = useRef(false)
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const cursorPositionRef = useRef<number | null>(null)
  const previousEditValueRef = useRef<string>(editValue)
  const [ipError, setIpError] = useState<string>('')
  const ipInputCursorRef = useRef<number | null>(null)

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      // Set initial height based on content
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 500)}px`
      
      textareaRef.current.focus()
      // Set cursor to end when first entering edit mode
      if (editValue) {
        const len = editValue.length
        textareaRef.current.setSelectionRange(len, len)
      }
    }
  }, [isEditing, editValue])

  // Restore cursor position and update height after value changes
  useLayoutEffect(() => {
    if (isEditing && textareaRef.current) {
      // Update height whenever editValue changes
      if (previousEditValueRef.current !== editValue) {
        // Use setTimeout to ensure DOM has updated with new value
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            const newHeight = Math.min(textareaRef.current.scrollHeight, 500)
            textareaRef.current.style.height = `${newHeight}px`
            
            // Restore cursor position if we have one saved
            if (cursorPositionRef.current !== null) {
              const pos = cursorPositionRef.current
              const maxPos = editValue.length
              const safePos = Math.min(pos, maxPos)
              textareaRef.current.setSelectionRange(safePos, safePos)
              cursorPositionRef.current = null
            }
          }
        }, 0)
      }
    }
    previousEditValueRef.current = editValue
  }, [editValue, isEditing])

  useEffect(() => {
    // Cleanup timeout on unmount
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current)
      }
    }
  }, [])

  // Initial focus when entering edit mode for IP input
  useEffect(() => {
    if (isEditing && fieldType === 'ip' && inputRef.current) {
      inputRef.current.focus()
      // Set cursor to end when first entering edit mode
      if (editValue) {
        const len = editValue.length
        inputRef.current.setSelectionRange(len, len)
      }
    }
  }, [isEditing, fieldType])

  // Restore focus and cursor position for IP input after re-render
  useLayoutEffect(() => {
    if (isEditing && fieldType === 'ip' && inputRef.current) {
      // Only restore cursor if we're not currently focused (to avoid interrupting user typing)
      if (ipInputCursorRef.current !== null && document.activeElement === inputRef.current) {
        const pos = ipInputCursorRef.current
        const maxPos = editValue.length
        const safePos = Math.min(pos, maxPos)
        inputRef.current.setSelectionRange(safePos, safePos)
        ipInputCursorRef.current = null
      }
    }
  }, [editValue, isEditing, fieldType])

  const handleIPChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    // Save cursor position before state update
    ipInputCursorRef.current = e.target.selectionStart
    onEdit(newValue)
    
    // Validate IP address - show error if there's content and it's invalid
    if (newValue.trim() && !isValidIPAddress(newValue)) {
      setIpError(IP_VALIDATION_ERROR)
    } else {
      setIpError('')
    }
  }

  // Validate on mount/editValue change to catch initial invalid values
  useEffect(() => {
    if (isEditing && fieldType === 'ip') {
      if (editValue.trim() && !isValidIPAddress(editValue)) {
        setIpError(IP_VALIDATION_ERROR)
      } else {
        setIpError('')
      }
    }
  }, [editValue, isEditing, fieldType])

  if (isEditing) {
    if (fieldType === 'ip') {
      return (
        <div className="w-full min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={handleIPChange}
            maxLength={15}
            placeholder={placeholder || 'npr. 192.168.1.1'}
            onBlur={async (e) => {
              if (isSavingRef.current) return
              
              if (blurTimeoutRef.current) {
                clearTimeout(blurTimeoutRef.current)
              }
              
              // Check immediately if clicking away (not on another editable cell)
              const activeElement = document.activeElement
              const currentElement = inputRef.current
              
              // Check if focus moved to another editable cell (has border-blue-500 class)
              const isAnotherEditableCell = activeElement?.closest('.border-blue-500') !== null &&
                                            activeElement !== currentElement
              
              // If clicking on another editable cell, use short delay
              // If clicking away completely, save immediately
              const delay = isAnotherEditableCell ? 100 : 0
              
              blurTimeoutRef.current = setTimeout(async () => {
                // Double-check active element after delay
                const finalActiveElement = document.activeElement
                
                // If the element regained focus or moved to another editable cell, don't save
                if (
                  finalActiveElement === currentElement ||
                  (finalActiveElement?.closest('.border-blue-500') !== null && finalActiveElement !== currentElement)
                ) {
                  return
                }
                
                if (!isEditing || !currentElement) {
                  return
                }
                
                // Only save if value actually changed
                if (editValue === value) {
                  // Still close the cell even if value didn't change
                  onCancel()
                  return
                }
                
                // Only save if IP is valid or empty
                if (!editValue || isValidIPAddress(editValue)) {
                  isSavingRef.current = true
                  try {
                    await onSave(editValue || null)
                  } catch (err) {
                    // Handle error silently or show message
                    console.error('Error saving IP address:', err)
                  } finally {
                    isSavingRef.current = false
                  }
                } else {
                  // Invalid IP - cancel and reset
                  onCancel()
                }
              }, delay)
            }}
            onFocus={(e) => {
              if (blurTimeoutRef.current) {
                clearTimeout(blurTimeoutRef.current)
                blurTimeoutRef.current = null
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                onCancel()
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                // Only save if IP is valid or empty
                if (!editValue || isValidIPAddress(editValue)) {
                  isSavingRef.current = true
                  onSave(editValue || null)
                    .catch((err) => {
                      console.error('Error saving IP address:', err)
                    })
                    .finally(() => {
                      isSavingRef.current = false
                    })
                }
              }
              if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.stopPropagation()
                // Don't prevent default - we want backspace to work normally
              }
            }}
            className={`w-full px-3 py-1.5 border-2 rounded-lg focus:outline-none focus:ring-2 bg-white text-slate-900 ${
              ipError 
                ? 'border-red-500 focus:ring-red-200' 
                : 'border-blue-500 focus:ring-blue-200'
            }`}
          />
          {ipError && (
            <div className="mt-1">
              <p className="text-xs text-red-600 font-medium">{ipError}</p>
            </div>
          )}
        </div>
      )
    }

    return (
      <div>
        <textarea
          ref={textareaRef}
          value={editValue}
          maxLength={maxLength}
          onChange={(e) => {
            // Clear any pending blur timeout when user is typing
            if (blurTimeoutRef.current) {
              clearTimeout(blurTimeoutRef.current)
              blurTimeoutRef.current = null
            }
            
            // Save cursor position before state update
            const cursorPosition = e.target.selectionStart
            const newValue = e.target.value
            
            // Save cursor position before state update
            cursorPositionRef.current = cursorPosition
            
            onEdit(newValue)
            
            // Height will be updated by useLayoutEffect after state update
          }}
          onBlur={async (e) => {
            // Prevent blur if we're already saving
            if (isSavingRef.current) return
            
            // Clear any existing timeout
            if (blurTimeoutRef.current) {
              clearTimeout(blurTimeoutRef.current)
            }
            
            // Check immediately if clicking away (not on another editable cell)
            const activeElement = document.activeElement
            const currentElement = textareaRef.current
            
            // Check if focus moved to another editable cell (has border-blue-500 class)
            const isAnotherEditableCell = activeElement?.closest('.border-blue-500') !== null &&
                                          activeElement !== currentElement
            
            // If clicking on another editable cell, use short delay
            // If clicking away completely, save immediately
            const delay = isAnotherEditableCell ? 100 : 0
            
            blurTimeoutRef.current = setTimeout(async () => {
              // Double-check active element after delay
              const finalActiveElement = document.activeElement
              
              // If the element regained focus or moved to another editable cell, don't save
              if (
                finalActiveElement === currentElement ||
                (finalActiveElement?.closest('.border-blue-500') !== null && finalActiveElement !== currentElement)
              ) {
                return
              }
              
              // Only save if we're still editing (component hasn't been unmounted)
              if (!isEditing || !currentElement) {
                return
              }
              
              // Only save if value actually changed
              if (editValue === value) {
                // Still close the cell even if value didn't change
                onCancel()
                return
              }
              
              isSavingRef.current = true
              try {
                await onSave(editValue || null)
              } finally {
                isSavingRef.current = false
              }
            }, delay)
          }}
          onFocus={(e) => {
            // Clear any pending blur timeout when element regains focus
            if (blurTimeoutRef.current) {
              clearTimeout(blurTimeoutRef.current)
              blurTimeoutRef.current = null
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onCancel()
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              isSavingRef.current = true
              onSave(editValue || null).finally(() => {
                isSavingRef.current = false
              })
            }
            // Prevent browser back navigation when backspace is pressed
            // Stop event propagation to prevent any parent handlers from interfering
            if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
              e.stopPropagation()
              // Don't prevent default - we want backspace to delete text normally
            }
          }}
          placeholder={placeholder}
          className="w-full px-3 py-1.5 border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 bg-white text-slate-900 resize-none overflow-hidden min-h-[60px] max-h-[500px]"
          style={{ height: 'auto' }}
          rows={1}
        />
        {maxLength && (
          <span className="text-xs text-slate-500 mt-1 block">
            {editValue.length}/{maxLength}
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      className={`px-2 py-1.5 rounded-md min-h-[60px] transition-colors group whitespace-pre-wrap break-words ${
        readOnly ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'
      }`}
      onClick={() => {
        if (!readOnly) {
          onEdit(value || '')
        }
      }}
    >
      {value || (
        <span className="text-slate-400 text-sm group-hover:text-slate-500">
          {readOnly ? (placeholder || '') : (placeholder || 'Klikni za uređivanje')}
        </span>
      )}
    </div>
  )
}

interface EditableDateCellProps {
  value: string | null
  isEditing: boolean
  editValue: string
  onEdit: (value: string) => void
  onSave: (value: string | null) => Promise<void>
  onCancel: () => void
  readOnly?: boolean
}

export function EditableDateCell({
  value,
  isEditing,
  editValue,
  onEdit,
  onSave,
  onCancel,
  readOnly = false,
}: EditableDateCellProps) {
  const displayValue = value ? new Date(value).toISOString().split('T')[0] : ''
  const inputRef = useRef<HTMLInputElement>(null)
  const isSavingRef = useRef(false)
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isEditing])

  useEffect(() => {
    // Cleanup timeout on unmount
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current)
      }
    }
  }, [])

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="date"
        value={editValue || displayValue}
        onChange={(e) => {
          // Clear any pending blur timeout when user is typing
          if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current)
            blurTimeoutRef.current = null
          }
          onEdit(e.target.value)
        }}
        onBlur={async (e) => {
          if (isSavingRef.current) return
          
          // Clear any existing timeout
          if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current)
          }
          
          // Check immediately if clicking away (not on another editable cell)
          const activeElement = document.activeElement
          const currentElement = inputRef.current
          
          // Check if focus moved to another editable cell (has border-blue-500 class)
          const isAnotherEditableCell = activeElement?.closest('.border-blue-500') !== null &&
                                        activeElement !== currentElement
          
          // If clicking on another editable cell, use short delay
          // If clicking away completely, save immediately
          const delay = isAnotherEditableCell ? 100 : 0
          
          blurTimeoutRef.current = setTimeout(async () => {
            // Double-check active element after delay
            const finalActiveElement = document.activeElement
            
            // If the element regained focus or moved to another editable cell, don't save
            if (
              finalActiveElement === currentElement ||
              (finalActiveElement?.closest('.border-blue-500') !== null && finalActiveElement !== currentElement)
            ) {
              return
            }
            
            // Only save if we're still editing (component hasn't been unmounted)
            if (!isEditing || !currentElement) {
              return
            }
            
            // Only save if value actually changed
            if (editValue === value) {
              // Still close the cell even if value didn't change
              onCancel()
              return
            }
            
            isSavingRef.current = true
            try {
              await onSave(editValue || null)
            } finally {
              isSavingRef.current = false
            }
          }, delay)
        }}
        onFocus={(e) => {
          // Clear any pending blur timeout when element regains focus
          if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current)
            blurTimeoutRef.current = null
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            isSavingRef.current = true
            onSave(editValue || null).finally(() => {
              isSavingRef.current = false
            })
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            onCancel()
          }
          // Prevent browser back navigation when backspace is pressed
          if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.stopPropagation()
            // Don't prevent default - we want backspace to work normally
          }
        }}
        className="w-full px-3 py-1.5 border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 bg-white text-slate-900"
      />
    )
  }

  return (
    <div
      className={`px-2 py-1.5 rounded-md min-h-[60px] flex items-center transition-colors group ${
        readOnly ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'
      }`}
      onClick={() => {
        if (!readOnly) {
          onEdit(displayValue)
        }
      }}
    >
      {value ? (
        new Date(value).toLocaleDateString('hr-HR')
      ) : (
        <span className="text-slate-400 text-sm group-hover:text-slate-500">
          {readOnly ? '' : 'Klikni za uređivanje'}
        </span>
      )}
    </div>
  )
}

