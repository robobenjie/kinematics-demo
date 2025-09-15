import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Kinematics Demo',
  description: 'Interactive demonstration of kinematics calculations',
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