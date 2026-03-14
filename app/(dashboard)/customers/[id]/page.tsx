'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ArrowLeft, Phone, MapPin, ChevronRight, Loader2 } from 'lucide-react'
import {
  formatNaira, formatNairaShort, formatDate,
  getStatusColor, getStatusLabel
} from '@/lib/utils'
import type { DebtStatus } from '@/types'

interface CustomerProfile {
  customer: {
    id: string
    name: string
    phone: string
    address: string | null
    notes: string | null
    isBlocked: boolean
    createdAt: string
  }
  stats: {
    totalDebt: number
    totalPaid: number
    outstandingBalance: number
    debtCount: number
    activeDebtCount: number
    paidDebtCount: number
  }
  debts: {
    id: string
    amount: number
    amountPaid: number
    balance: number
    status: DebtStatus
    description: string | null
    createdAt: string
    dueDate: string | null
  }[]
}

export default function CustomerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/customers/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) setProfile(d.data)
        else router.push('/customers')
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#1A5C2A]" />
      </div>
    )
  }

  if (!profile) return null

  const { customer, stats, debts } = profile

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/customers" className="text-white/70 hover:text-white">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="text-white text-xl font-bold">Customer Profile</h1>
        </div>

        {/* Customer avatar + info */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#FFC107] flex items-center justify-center text-gray-900 font-bold text-2xl flex-shrink-0">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white text-xl font-bold truncate">{customer.name}</h2>
            <a href={`tel:${customer.phone}`} className="flex items-center gap-1.5 text-green-200 text-sm mt-0.5">
              <Phone size={14} />
              {customer.phone}
            </a>
            {customer.address && (
              <div className="flex items-center gap-1.5 text-green-300 text-xs mt-0.5">
                <MapPin size={12} />
                <span className="truncate">{customer.address}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="px-4 -mt-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="card text-center">
            <p className="text-xl font-bold text-red-600">{formatNairaShort(stats.outstandingBalance)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Outstanding</p>
          </div>
          <div className="card text-center">
            <p className="text-xl font-bold text-green-700">{formatNairaShort(stats.totalPaid)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Total Paid</p>
          </div>
          <div className="card text-center">
            <p className="text-xl font-bold text-gray-900">{stats.debtCount}</p>
            <p className="text-xs text-gray-500 mt-0.5">Transactions</p>
          </div>
        </div>
      </div>

      {/* Notes */}
      {customer.notes && (
        <div className="px-4 mt-4">
          <div className="card">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Notes</p>
            <p className="text-gray-700 text-sm">{customer.notes}</p>
          </div>
        </div>
      )}

      {/* Add debt button */}
      <div className="px-4 mt-4">
        <Link
          href={`/debts/new?customerId=${customer.id}`}
          className="btn-gold w-full flex items-center justify-center gap-2 text-sm"
        >
          ➕ Add New Debt for {customer.name.split(' ')[0]}
        </Link>
      </div>

      {/* Debt history */}
      <div className="px-4 mt-6 mb-4">
        <h2 className="font-bold text-gray-900 text-lg mb-3">
          Debt History ({stats.debtCount})
        </h2>

        {debts.length === 0 ? (
          <div className="card text-center py-8">
            <p className="text-3xl mb-2">🎉</p>
            <p className="text-gray-500">No debts recorded for this customer</p>
          </div>
        ) : (
          <div className="space-y-2">
            {debts.map(debt => (
              <Link key={debt.id} href={`/debts/${debt.id}`}>
                <div className="card flex items-center gap-3 active:scale-[0.99] transition-transform">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`badge ${getStatusColor(debt.status)}`}>
                        {getStatusLabel(debt.status)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                      {debt.description ?? 'No description'} · {formatDate(debt.createdAt)}
                    </p>
                    {debt.dueDate && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        Due: {formatDate(debt.dueDate)}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0 flex items-center gap-1">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{formatNaira(debt.amount)}</p>
                      {debt.status !== 'PAID' && debt.amountPaid > 0 && (
                        <p className="text-xs text-green-600">
                          -{formatNairaShort(debt.amountPaid)} paid
                        </p>
                      )}
                    </div>
                    <ChevronRight size={16} className="text-gray-300" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
