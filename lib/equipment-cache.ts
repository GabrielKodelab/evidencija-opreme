import { Equipment } from '@/types/equipment'

interface CacheEntry {
  data: Equipment | Equipment[]
  timestamp: number
}

const cache = new Map<string, CacheEntry>()
const TTL = 5 * 60 * 1000 // 5 minutes

export const equipmentCache = {
  get: (key: string): Equipment | Equipment[] | undefined => {
    const entry = cache.get(key)
    if (entry && Date.now() - entry.timestamp < TTL) {
      return entry.data
    }
    if (entry) {
      cache.delete(key)
    }
    return undefined
  },

  set: (key: string, data: Equipment | Equipment[]): void => {
    cache.set(key, { data, timestamp: Date.now() })
  },

  delete: (key: string): void => {
    cache.delete(key)
  },

  updateItem: (id: string, updatedItem: Equipment): void => {
    const itemKey = `equipment-${id}`
    if (cache.has(itemKey)) {
      cache.set(itemKey, { data: updatedItem, timestamp: Date.now() })
    }

    const listKey = 'equipment-list'
    const listEntry = cache.get(listKey)
    if (listEntry && Array.isArray(listEntry.data)) {
      const updatedList = listEntry.data.map(item =>
        item.id === id ? updatedItem : item
      )
      cache.set(listKey, { data: updatedList, timestamp: Date.now() })
    }
  },

  addItem: (newItem: Equipment): void => {
    const listKey = 'equipment-list'
    const listEntry = cache.get(listKey)
    if (listEntry && Array.isArray(listEntry.data)) {
      cache.set(listKey, { data: [newItem, ...listEntry.data], timestamp: Date.now() })
    }
  },

  deleteItem: (id: string): void => {
    const itemKey = `equipment-${id}`
    cache.delete(itemKey)

    const listKey = 'equipment-list'
    const listEntry = cache.get(listKey)
    if (listEntry && Array.isArray(listEntry.data)) {
      const updatedList = listEntry.data.filter(item => item.id !== id)
      cache.set(listKey, { data: updatedList, timestamp: Date.now() })
    }
  },
}
