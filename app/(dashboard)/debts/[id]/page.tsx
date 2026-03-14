'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  ArrowLeft, MessageCircle, Phone, Banknote, CheckCircle2,
  Loader2, ChevronDown, Clock
} from 'lucide-react'
import {
  formatNaira, formatDate, formatRelativeTime,
  getStatusColor, getStatusLabel, calculateProgress, isOverdue
} from '@/lib/utils'
import type { DebtStatus, PaymentMethod } from '@/types'

interface Payment {
  id: string
  amount: number
  method: PaymentMethod
  notes: string | null
  paidAt: string
}

interface Debt {
  id: string
  amount: number
  amountPaid: number
  balance: number
  status: DebtStatus
  description: string | null
  dueDate: string | null
  createdAt: string
  currency: string
  customer: {
    id: string
    name: string
    phone: string
    address: string | null
  }
  payments: Payment[]
  reminderLogs: {
    id: string
    channel: string
    status: string
    createdAt: string
  }[]
}

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'POS', label: 'POS Terminal' },
  { value: 'USSD', label: 'USSD' },
  { value: 'MOBILE_MONEY', label: 'Mobile Money' },
]

export default function DebtDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [debt, setDebt] = useState<Debt | null>(null)
  const [loading, setLoading] = useState(true)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [paying, setPaying] = useState(false)
  const [sendingReminder, setSendingReminder] = useState(false)

  const fetchDebt = async () => {
    try {
      const res = await fetch(`/api/debts/${id}`)
      const data = await res.json()
      if (data.success) setDebt(data.data)
      else router.push('/debts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDebt() }, [id])

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) return

    setPaying(true)
    try {
      const res = await fetch(`/api/debts/${id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(paymentAmount),
          method: paymentMethod,
          notes: paymentNotes.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!data.success) {
        toast.error(data.error)
        return
      }
      toast.success(data.message)
      setShowPaymentModal(false)
      setPaymentAmount('')
      setPaymentNotes('')
      await fetchDebt()
    } catch {
      toast.error('Network error')
    } finally {
      setPaying(false)
    }
  }

  const handleReminder = async (channel: 'SMS' | 'WHATSAPP') => {
    setSendingReminder(true)
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debtId: id, channel }),
      })
      const data = await res.json()
      if (!data.success) toast.error(data.error)
      else toast.success(data.message)
      await fetchDebt()
    } catch {
      toast.error('Failed to send reminder')
    } finally {
      setSendingReminder(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#1A5C2A]" />
      </div>
    )
  }

  if (!debt) return null

  const progress = calculateProgress(debt.amount, debt.amountPaid)
  const overdue = isOverdue(debt.dueDate)

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-6">
        <div className="flex items-center gap-3 mb-5">
          <Link href="/debts" className="text-white/70 hover:text-white">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="text-white text-xl font-bold truncate">{debt.customer.name}</h1>
        </div>

        {/* Balance card */}
        <div className="bg-white/10 rounded-2xl p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-green-200 text-sm">Amount Owed</p>
              <p className="text-white text-3xl font-bold mt-1">{formatNaira(debt.balance)}</p>
              {debt.amountPaid > 0 && (
                <p className="text-green-300 text-sm mt-1">
                  Paid: {formatNaira(debt.amountPaid)} of {formatNaira(debt.amount)}
                </p>
              )}
            </div>
            <span className={`badge ${getStatusColor(debt.status)}`}>
              {getStatusLabel(debt.status)}
            </span>
          </div>

          {/* Progress bar */}
          {debt.amountPaid > 0 && (
            <div className="mt-4">
              <div className="bg-white/20 rounded-full h-2">
                <div
                  className="bg-[#FFC107] rounded-full h-2 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-green-200 text-xs mt-1">{progress}% paid</p>
            </div>
          )}

          {/* Due date warning */}
          {debt.dueDate && (
            <div className={`flex items-center gap-1.5 mt-3 text-sm ${overdue ? 'text-red-300' : 'text-green-200'}`}>
              <Clock size={14} />
              <span>
                {overdue ? '⚠️ Overdue since' : 'Due'} {formatDate(debt.dueDate)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Action buttons */}
        {debt.status !== 'PAID' && debt.status !== 'CANCELLED' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setShowPaymentModal(true)}
              className="btn-primary flex flex-col items-center gap-1 py-3 px-2 text-xs"
            >
              <Banknote size={20} />
              Mark Paid
            </button>
            <button
              onClick={() => handleReminder('WHATSAPP')}
              disabled={sendingReminder}
              className="btn-outline flex flex-col items-center gap-1 py-3 px-2 text-xs"
            >
              <MessageCircle size={20} />
              WhatsApp
            </button>
            <button
              onClick={() => handleReminder('SMS')}
              disabled={sendingReminder}
              className="btn-outline flex flex-col items-center gap-1 py-3 px-2 text-xs"
            >
              <Phone size={20} />
              SMS
            </button>
          </div>
        )}

        {/* Debt info */}
        <div className="card space-y-3">
          <h2 className="font-bold text-gray-900">📋 Debt Info</h2>
          <div className="space-y-2 text-sm">
            {debt.description && (
              <div className="flex justify-between">
                <span className="text-gray-500">Description</span>
                <span className="text-gray-900 font-medium text-right max-w-[60%]">{debt.description}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Date Added</span>
              <span className="text-gray-900 font-medium">{formatDate(debt.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total Amount</span>
              <span className="text-gray-900 font-medium">{formatNaira(debt.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Amount Paid</span>
              <span className="text-green-700 font-medium">{formatNaira(debt.amountPaid)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="text-gray-700 font-semibold">Balance</span>
              <span className="text-gray-900 font-bold">{formatNaira(debt.balance)}</span>
            </div>
          </div>
        </div>

        {/* Customer info */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900">👤 Customer</h2>
            <Link href={`/customers/${debt.customer.id}`} className="text-[#1A5C2A] text-sm font-medium">
              View Profile →
            </Link>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Name</span>
              <span className="text-gray-900 font-medium">{debt.customer.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Phone</span>
              <a href={`tel:${debt.customer.phone}`} className="text-[#1A5C2A] font-medium">
                {debt.customer.phone}
              </a>
            </div>
            {debt.customer.address && (
              <div className="flex justify-between">
                <span className="text-gray-500">Address</span>
                <span className="text-gray-900 text-right max-w-[60%]">{debt.customer.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Payment history */}
        {debt.payments.length > 0 && (
          <div className="card space-y-3">
            <h2 className="font-bold text-gray-900">💵 Payment History</h2>
            <div className="space-y-2">
              {debt.payments.map(p => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{formatNaira(p.amount)}</p>
                    <p className="text-xs text-gray-400">{p.method} · {formatRelativeTime(p.paidAt)}</p>
                    {p.notes && <p className="text-xs text-gray-500 mt-0.5">{p.notes}</p>}
                  </div>
                  <CheckCircle2 size={18} className="text-green-500" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reminder history */}
        {debt.reminderLogs.length > 0 && (
          <div className="card space-y-3">
            <h2 className="font-bold text-gray-900">🔔 Reminders Sent</h2>
            <div className="space-y-2">
              {debt.reminderLogs.map(log => (
                <div key={log.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span>{log.channel === 'WHATSAPP' ? '💬' : '📱'}</span>
                    <span className="text-gray-600">{log.channel}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${log.status === 'SENT' ? 'text-green-600' : 'text-red-500'}`}>
                      {log.status}
                    </span>
                    <span className="text-gray-400 text-xs">{formatRelativeTime(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end" onClick={() => setShowPaymentModal(false)}>
          <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-5" />
            <h2 className="text-xl font-bold text-gray-900 mb-1">Record Payment</h2>
            <p className="text-gray-500 text-sm mb-5">Balance: {formatNaira(debt.balance)}</p>

            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Amount (₦) *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 font-bold">₦</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder={debt.balance.toString()}
                    min="1"
                    max={debt.balance}
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(e.target.value)}
                    className="input pl-8 text-xl font-bold"
                    required
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentAmount(debt.balance.toString())}
                  className="text-[#1A5C2A] text-xs font-medium mt-1"
                >
                  Set full balance (₦{debt.balance.toLocaleString()})
                </button>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Payment Method</label>
                <div className="relative">
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="input appearance-none pr-10"
                  >
                    {PAYMENT_METHODS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Notes (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Cash at market"
                  value={paymentNotes}
                  onChange={e => setPaymentNotes(e.target.value)}
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button type="button" onClick={() => setShowPaymentModal(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={paying} className="btn-primary flex items-center justify-center gap-2">
                  {paying ? <Loader2 size={16} className="animate-spin" /> : null}
                  {paying ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
