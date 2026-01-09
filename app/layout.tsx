import type { Metadata } from 'next'
import './globals.css'

/**
 * Favicon Attribution:
 * Computer icons created by Freepik - Flaticon
 * https://www.flaticon.com/free-icons/computer
 */

export const metadata: Metadata = {
  title: 'Evidencija Opreme - IT Oprema',
  description: 'Upravljanje i praćenje IT opreme',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

