'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, Plus, Filter, ChevronRight } from 'lucide-react'
import { formatNairaShort, formatRelativeTime, getStatusColor, getStatusLabel } from '@/lib/utils'
import type { DebtStatus } from '@/types'

const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Part Paid', value: 'PARTIAL' },
  { label: 'Paid', value: 'PAID' },
  { label: 'Overdue', value: 'OVERDUE' },
]

interface Debt {
  id: string
  amount: number
  amountPaid: number
  balance: number
  status: DebtStatus
  description: string | null
  createdAt: string
  dueDate: string | null
  customer: { id: string; name: string; phone: string }
}

export default function DebtsPage() {
  const [debts, setDebts] = useState<Debt[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const fetchDebts = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (status !== 'ALL') params.set('status', status)
        if (search) params.set('search', search)
        const res = await fetch(`/api/debts?${params}`)
        const data = await res.json()
        if (data.success) {
          setDebts(data.data.debts)
          setTotal(data.data.pagination.total)
        }
      } finally {
        setLoading(false)
      }
    }

    const timer = setTimeout(fetchDebts, search ? 400 : 0)
    return () => clearTimeout(timer)
  }, [status, search])

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-bold">Debt List</h1>
            <p className="text-green-300 text-sm mt-0.5">{total} total records</p>
          </div>
          <Link
            href="/debts/new"
            className="flex items-center gap-1.5 bg-[#FFC107] text-gray-900 font-semibold text-sm px-4 py-2 rounded-xl active:scale-95 transition-transform"
          >
            <Plus size={16} />
            New
          </Link>
        </div>

        {/* Search */}
        <div className="mt-4 relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFC107]"
          />
        </div>
      </div>

      {/* Status filter tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => setStatus(tab.value)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              status === tab.value
                ? 'bg-[#1A5C2A] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="px-4 py-4 space-y-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-20 skeleton" />
          ))
        ) : debts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-4">📭</p>
            <p className="text-gray-500 font-semibold text-lg">Nobody owe you</p>
            <p className="text-gray-400 text-sm mt-1">For this category at least 😄</p>
            <Link href="/debts/new" className="btn-primary inline-flex mt-4 items-center gap-2">
              <Plus size={16} /> Add First Debt
            </Link>
          </div>
        ) : (
          debts.map(debt => (
            <Link key={debt.id} href={`/debts/${debt.id}`}>
              <div className="card flex items-center gap-3 active:scale-[0.99] transition-transform">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-[#1A5C2A] flex items-center justify-center text-white font-bold flex-shrink-0">
                  {debt.customer.name.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{debt.customer.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {debt.description ?? 'No description'} · {formatRelativeTime(debt.createdAt)}
                  </p>
                  <div className="mt-1">
                    <span className={`badge ${getStatusColor(debt.status)}`}>
                      {getStatusLabel(debt.status)}
                    </span>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-right flex-shrink-0 flex items-center gap-1">
                  <div>
                    <p className="font-bold text-gray-900">{formatNairaShort(debt.balance)}</p>
                    {debt.amountPaid > 0 && (
                      <p className="text-xs text-gray-400">of {formatNairaShort(debt.amount)}</p>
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
