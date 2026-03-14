'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, ChevronRight, Users } from 'lucide-react'
import { formatNairaShort } from '@/lib/utils'

interface Customer {
  id: string
  name: string
  phone: string
  address: string | null
  outstandingBalance: number
  debtCount: number
  totalDebt: number
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const params = search ? `?search=${encodeURIComponent(search)}` : ''
        const res = await fetch(`/api/customers${params}`)
        const data = await res.json()
        if (data.success) setCustomers(data.data)
      } finally {
        setLoading(false)
      }
    }, search ? 400 : 0)
    return () => clearTimeout(timer)
  }, [search])

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-bold">Customers</h1>
            <p className="text-green-300 text-sm mt-0.5">{customers.length} people</p>
          </div>
          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
        </div>

        <div className="mt-4 relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search customers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFC107]"
          />
        </div>
      </div>

      <div className="px-4 py-4 space-y-2">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card h-20 skeleton" />
          ))
        ) : customers.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-4">👥</p>
            <p className="text-gray-500 font-semibold text-lg">No customers yet</p>
            <p className="text-gray-400 text-sm mt-1">Add a debt to create your first customer</p>
          </div>
        ) : (
          customers.map(customer => (
            <Link key={customer.id} href={`/customers/${customer.id}`}>
              <div className="card flex items-center gap-3 active:scale-[0.99] transition-transform">
                {/* Avatar */}
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
                  style={{ backgroundColor: customer.outstandingBalance > 0 ? '#1A5C2A' : '#6b7280' }}
                >
                  {customer.name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{customer.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{customer.phone}</p>
                  {customer.address && (
                    <p className="text-xs text-gray-400 truncate">{customer.address}</p>
                  )}
                </div>

                <div className="text-right flex-shrink-0 flex items-center gap-1">
                  <div>
                    {customer.outstandingBalance > 0 ? (
                      <>
                        <p className="font-bold text-red-600 text-sm">
                          {formatNairaShort(customer.outstandingBalance)}
                        </p>
                        <p className="text-xs text-gray-400">outstanding</p>
                      </>
                    ) : (
                      <p className="text-xs text-green-600 font-medium">All Clear ✅</p>
                    )}
                  </div>
                  <ChevronRight size={16} className="text-gray-300 ml-1" />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
