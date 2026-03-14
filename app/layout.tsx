import type { Metadata, Viewport } from 'next'
import { Toaster } from 'react-hot-toast'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Owe.ng — Who Owe You?',
    template: '%s | Owe.ng',
  },
  description: 'Track who owes you money. Send reminders. Get paid. The debt tracker built for Nigerian market traders.',
  keywords: ['debt tracker', 'Nigeria', 'market trader', 'credit', 'owe money', 'reminders'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Owe.ng',
  },
  openGraph: {
    title: 'Owe.ng — Who Owe You?',
    description: 'Debt & credit tracker for Nigerian market traders.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#1A5C2A',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '12px',
              fontWeight: 500,
              fontSize: '14px',
            },
            success: {
              style: {
                background: '#1A5C2A',
                color: '#fff',
              },
              iconTheme: {
                primary: '#FFC107',
                secondary: '#1A5C2A',
              },
            },
            error: {
              style: {
                background: '#dc2626',
                color: '#fff',
              },
            },
          }}
        />
      </body>
    </html>
  )
}
