'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { LogOut, User, Building2, ChevronRight, Shield } from 'lucide-react'

interface UserProfile {
  id: string
  phone: string
  name: string | null
  businessName: string | null
}

export default function SettingsPage() {
  const router = useRouter()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Get user from a profile endpoint (or from JWT)
    fetch('/api/dashboard')
      .then(r => r.json())
      .catch(() => {})
  }, [])

  const handleLogout = async () => {
    setLoading(true)
    try {
      await fetch('/api/auth/verify-otp', { method: 'DELETE' })
      toast.success('Logged out successfully')
      router.push('/login')
    } catch {
      toast.error('Logout failed')
    } finally {
      setLoading(false)
    }
  }

  const sections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Profile & Name', href: '#', value: 'Manage your info' },
        { icon: Building2, label: 'Business Name', href: '#', value: 'Set business name' },
        { icon: Shield, label: 'Security', href: '#', value: 'Change PIN' },
      ],
    },
  ]

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-8">
        <h1 className="text-white text-2xl font-bold">Settings</h1>
        <p className="text-green-300 text-sm mt-0.5">Manage your account</p>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* App info card */}
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 bg-[#FFC107] rounded-2xl flex items-center justify-center text-3xl shadow-sm">
            💰
          </div>
          <div>
            <h2 className="font-bold text-gray-900 text-lg">Owe.ng</h2>
            <p className="text-gray-500 text-sm">Debt Tracker for Nigerian Traders</p>
            <p className="text-gray-400 text-xs mt-0.5">Version 1.0.0 MVP</p>
          </div>
        </div>

        {/* Settings sections */}
        {sections.map(section => (
          <div key={section.title} className="card space-y-1 p-0 overflow-hidden">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 pt-4 pb-2">
              {section.title}
            </p>
            {section.items.map((item, idx) => (
              <button
                key={idx}
                className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
              >
                <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center">
                  <item.icon size={18} className="text-[#1A5C2A]" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900 text-sm">{item.label}</p>
                  <p className="text-xs text-gray-400">{item.value}</p>
                </div>
                <ChevronRight size={16} className="text-gray-300" />
              </button>
            ))}
          </div>
        ))}

        {/* About */}
        <div className="card space-y-2">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">About</p>
          <p className="text-sm text-gray-600">
            Owe.ng is built for Nigerian market traders who need a simple way to track who owes them money and send reminders.
          </p>
          <p className="text-xs text-gray-400">
            Built with ❤️ by Mpaukwu Trading Tech Team
          </p>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          disabled={loading}
          className="btn-danger w-full flex items-center justify-center gap-2"
        >
          <LogOut size={18} />
          {loading ? 'Logging out...' : 'Log Out'}
        </button>
      </div>
    </div>
  )
}
