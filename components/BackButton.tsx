'use client'

import { useRouter } from 'next/navigation'
import { startTransition } from 'react'
import Link from 'next/link'

interface BackButtonProps {
  href?: string
  className?: string
  children: React.ReactNode
}

export function BackButton({ href = '/', className, children }: BackButtonProps) {
  const router = useRouter()
  
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    // Use startTransition to make navigation feel instant
    startTransition(() => {
      router.push(href)
    })
  }
  
  return (
    <Link
      href={href}
      onClick={handleClick}
      prefetch={true}
      className={className}
    >
      {children}
    </Link>
  )
}

