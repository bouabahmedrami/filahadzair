// app/layout.tsx
import type { Metadata, Viewport } from 'next'
import { Tajawal } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const tajawal = Tajawal({
  weight: ['300', '400', '500', '700', '800'],
  subsets: ['arabic', 'latin'],
  variable: '--font-tajawal',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'FilahaDzair - Gestion Agricole Intelligente',
  description: 'Plateforme de gestion agricole pour les Directions des Services Agricoles d\'Algérie.',
  manifest: '/manifest.json',
  keywords: ['agriculture', 'algérie', 'DSA', 'cultures', 'élevage', 'céréales', 'carte'],
}

export const viewport: Viewport = {
  themeColor: '#0d2b1a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" dir="ltr">
      <body className={`${tajawal.variable} font-sans antialiased`}>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
