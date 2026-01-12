// Client-side auth cache for instant role access
// This prevents blocking auth checks on every request

interface AuthCache {
  role: 'admin' | 'user' | null
  email: string | null
  timestamp: number
}

const CACHE_KEY = 'auth_cache'
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

export const authCache = {
  get: (): { role: 'admin' | 'user' | null; email: string | null } | null => {
    if (typeof window === 'undefined') return null
    
    try {
      const cached = localStorage.getItem(CACHE_KEY)
      if (!cached) return null
      
      const data: AuthCache = JSON.parse(cached)
      const now = Date.now()
      
      // Return cached data if still valid
      if (now - data.timestamp < CACHE_TTL) {
        return { role: data.role, email: data.email }
      }
      
      // Cache expired, remove it
      localStorage.removeItem(CACHE_KEY)
      return null
    } catch {
      return null
    }
  },

  set: (role: 'admin' | 'user' | null, email: string | null): void => {
    if (typeof window === 'undefined') return
    
    try {
      const data: AuthCache = {
        role,
        email,
        timestamp: Date.now(),
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(data))
    } catch {
      // Ignore localStorage errors
    }
  },

  clear: (): void => {
    if (typeof window === 'undefined') return
    try {
      localStorage.removeItem(CACHE_KEY)
    } catch {
      // Ignore localStorage errors
    }
  },
}
