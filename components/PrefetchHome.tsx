'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export function PrefetchHome() {
  const router = useRouter()
  
  useEffect(() => {
    // Aggressively prefetch the main table page when on details page
    // Prefetch immediately and also on a slight delay to ensure it's ready
    router.prefetch('/')
    
    // Also prefetch after a short delay to ensure it's cached
    const timeoutId = setTimeout(() => {
      router.prefetch('/')
    }, 100)
    
    return () => clearTimeout(timeoutId)
  }, [router])
  
  return null
}

