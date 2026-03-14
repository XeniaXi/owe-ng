'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, FileText, Users, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: Home, label: 'Home' },
  { href: '/debts', icon: FileText, label: 'Debts' },
  { href: '/customers', icon: Users, label: 'Customers' },
  { href: '/settings', icon: Settings, label: 'Settings' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 nav-safe">
      <div className="flex items-center justify-around py-2">
        {NAV_ITEMS.map(item => {
          const isActive = pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href))
          const Icon = item.icon

          return (
            <Link key={item.href} href={item.href}>
              <div className={`flex flex-col items-center gap-1 px-5 py-1 rounded-xl transition-all ${
                isActive ? 'text-[#1A5C2A]' : 'text-gray-400'
              }`}>
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  fill={isActive ? 'rgba(26,92,42,0.1)' : 'none'}
                />
                <span className={`text-xs font-medium ${isActive ? 'text-[#1A5C2A]' : 'text-gray-400'}`}>
                  {item.label}
                </span>
                {isActive && (
                  <div className="w-1.5 h-1.5 rounded-full bg-[#FFC107] -mt-0.5" />
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
