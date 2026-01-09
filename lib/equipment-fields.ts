/**
 * Field configuration constants for equipment forms
 */

import { Equipment } from '@/types/equipment'

export type FieldType = 'text' | 'date' | 'ip'

export interface FieldConfig {
  key: keyof Equipment
  label: string
  placeholder?: string
  maxLength?: number
  fieldType?: FieldType
}

/**
 * Field configurations with validation rules
 */
export const EQUIPMENT_FIELD_CONFIGS: FieldConfig[] = [
  { key: 'vrsta', label: 'Vrsta', placeholder: 'Vrsta opreme', maxLength: 100 },
  { key: 'sifra', label: 'Šifra', placeholder: 'Serijski broj', maxLength: 100 },
  { key: 'naziv_modela', label: 'Naziv modela', maxLength: 100 },
  { key: 'ime_racunala', label: 'Ime računala', maxLength: 100 },
  { key: 'korisnik', label: 'Korisnik', maxLength: 100 },
  { key: 'mjesto', label: 'Mjesto', maxLength: 100 },
  { key: 'soba', label: 'Soba', maxLength: 50 },
  { key: 'lokacija', label: 'Lokacija', maxLength: 100 },
  { key: 'nula', label: '0', maxLength: 50 },
  { key: 'datum', label: 'Datum', fieldType: 'date' },
  { key: 'ip_adresa', label: 'IP adresa', placeholder: 'npr. 192.168.1.1', fieldType: 'ip' },
  { key: 'vnc', label: 'VNC', maxLength: 100 },
  { key: 'biljeske', label: 'Bilješke', maxLength: 500 },
  { key: 'narudzba', label: 'Narudžba', maxLength: 500 },
]

/**
 * Get field configuration by key
 */
export function getFieldConfig(key: keyof Equipment): FieldConfig | undefined {
  return EQUIPMENT_FIELD_CONFIGS.find(config => config.key === key)
}

/**
 * Get max length for a field
 */
export function getFieldMaxLength(key: keyof Equipment): number | undefined {
  return getFieldConfig(key)?.maxLength
}

/**
 * Get field type for a field
 */
export function getFieldType(key: keyof Equipment): FieldType {
  return getFieldConfig(key)?.fieldType || 'text'
}
