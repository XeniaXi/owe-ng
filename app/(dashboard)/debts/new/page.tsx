'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ArrowLeft, Loader2, ChevronDown } from 'lucide-react'

interface Customer {
  id: string
  name: string
  phone: string
}

export default function AddDebtPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [existingCustomers, setExistingCustomers] = useState<Customer[]>([])
  const [useExisting, setUseExisting] = useState(false)

  // Form state
  const [customerId, setCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')

  useEffect(() => {
    fetch('/api/customers')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.data.length > 0) {
          setExistingCustomers(d.data)
        }
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Enter a valid amount abeg')
      return
    }

    setLoading(true)
    try {
      const body: Record<string, unknown> = {
        amount: parseFloat(amount),
        description: description.trim() || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      }

      if (useExisting && customerId) {
        body.customerId = customerId
      } else {
        body.customerName = customerName.trim()
        body.customerPhone = customerPhone.trim()
      }

      const res = await fetch('/api/debts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()

      if (!data.success) {
        toast.error(data.error)
        return
      }

      toast.success(data.message)
      router.push('/debts')
    } catch {
      toast.error('Network error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-6">
        <div className="flex items-center gap-3">
          <Link href="/debts" className="text-white/70 hover:text-white">
            <ArrowLeft size={24} />
          </Link>
          <div>
            <h1 className="text-white text-2xl font-bold">Who Owe You?</h1>
            <p className="text-green-300 text-sm">Add new debt record</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-4 py-6 space-y-5">
        {/* Customer section */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-900 text-lg">👤 Customer</h2>

          {existingCustomers.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUseExisting(false)}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border-2 transition-all ${
                  !useExisting ? 'border-[#1A5C2A] bg-green-50 text-[#1A5C2A]' : 'border-gray-200 text-gray-500'
                }`}
              >
                New Customer
              </button>
              <button
                type="button"
                onClick={() => setUseExisting(true)}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border-2 transition-all ${
                  useExisting ? 'border-[#1A5C2A] bg-green-50 text-[#1A5C2A]' : 'border-gray-200 text-gray-500'
                }`}
              >
                Existing Customer
              </button>
            </div>
          )}

          {useExisting ? (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Select Customer
              </label>
              <div className="relative">
                <select
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                  className="input appearance-none pr-10"
                  required
                >
                  <option value="">-- Pick a customer --</option>
                  {existingCustomers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Emeka Obi"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="08012345678"
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  className="input"
                  required
                />
              </div>
            </>
          )}
        </div>

        {/* Debt details */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-900 text-lg">💰 Debt Details</h2>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Amount (₦) *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 font-bold">₦</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="0"
                min="0"
                step="50"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="input pl-8 text-xl font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              What Did They Buy? (optional)
            </label>
            <textarea
              placeholder="e.g. 2 bags of rice + tomato paste"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="input resize-none h-20"
              maxLength={500}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Due Date (optional)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="input"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full flex items-center justify-center gap-2 text-base"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : '💾'}
          {loading ? 'Saving...' : 'Record This Debt'}
        </button>
      </form>
    </div>
  )
}
