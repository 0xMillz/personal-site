import './globals.css'
import { Analytics } from '@vercel/analytics/react'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL('https://millsmcilroy.com'),
  title: 'Mills McIlroy',
  description: "Conway's Game of Life.",
  authors: [{ name: 'Mills McIlroy' }],
  creator: 'Mills McIlroy',
  openGraph: {
    title: 'Mills McIlroy',
    description: "Conway's Game of Life.",
    siteName: 'Mills McIlroy',
    locale: 'en_US',
    type: 'website',
    url: 'https://millsmcilroy.com',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: '#05060a',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
