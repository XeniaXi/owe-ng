'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Phone, MessageCircle, Loader2 } from 'lucide-react'

type Step = 'phone' | 'otp' | 'profile'
type Channel = 'sms' | 'whatsapp'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [channel, setChannel] = useState<Channel>('sms')
  const [name, setName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [loading, setLoading] = useState(false)
  const [isNewUser, setIsNewUser] = useState(false)

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim()) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), channel }),
      })
      const data = await res.json()

      if (!data.success) {
        toast.error(data.error)
        return
      }

      toast.success(data.message)

      // Dev mode: auto-fill OTP
      if (data.data._devCode) {
        setOtp(data.data._devCode)
        toast(`DEV MODE: Code is ${data.data._devCode}`, { icon: '🛠️' })
      }

      setStep('otp')
    } catch {
      toast.error('Network error. Check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp }),
      })
      const data = await res.json()

      if (!data.success) {
        toast.error(data.error)
        return
      }

      if (data.data.user.isNewUser) {
        setIsNewUser(true)
        setStep('profile')
        toast.success('Welcome to Owe.ng! 🎉')
      } else {
        toast.success(data.message)
        router.push('/dashboard')
      }
    } catch {
      toast.error('Network error. Check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp, name, businessName }),
      })
      const data = await res.json()

      if (!data.success) {
        toast.error(data.error)
        return
      }

      toast.success('Profile saved! Welcome aboard! 🚀')
      router.push('/dashboard')
    } catch {
      toast.error('Network error. Check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A5C2A] via-green-700 to-[#0e3317] flex flex-col">
      {/* Header */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-16 pb-8">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-[#FFC107] rounded-3xl mb-4 shadow-lg">
            <span className="text-4xl">💰</span>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Owe.ng</h1>
          <p className="text-green-200 mt-2 text-lg">Who owe you? Track am here.</p>
        </div>

        {/* Card */}
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6">
          {/* Step: Phone */}
          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Enter Your Number</h2>
                <p className="text-gray-500 mt-1 text-sm">We go send you a code to verify</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                      <span className="text-gray-400 font-medium text-sm">🇳🇬 +234</span>
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      placeholder="0812 345 6789"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="input pl-20"
                      required
                    />
                  </div>
                </div>

                {/* Channel selector */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Send code via
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setChannel('sms')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-sm font-medium transition-all ${
                        channel === 'sms'
                          ? 'border-[#1A5C2A] bg-green-50 text-[#1A5C2A]'
                          : 'border-gray-200 text-gray-500'
                      }`}
                    >
                      <Phone size={16} />
                      SMS
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('whatsapp')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-sm font-medium transition-all ${
                        channel === 'whatsapp'
                          ? 'border-[#1A5C2A] bg-green-50 text-[#1A5C2A]'
                          : 'border-gray-200 text-gray-500'
                      }`}
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" disabled={loading || !phone} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                {loading ? 'Sending...' : 'Send Code'}
              </button>
            </form>
          )}

          {/* Step: OTP */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Enter Code</h2>
                <p className="text-gray-500 mt-1 text-sm">
                  We send 6-digit code to <span className="font-semibold text-gray-700">{phone}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input text-center text-2xl font-bold tracking-[0.5em]"
                  required
                />
              </div>

              <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>

              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-full text-center text-sm text-gray-500 hover:text-gray-700"
              >
                ← Change number or resend
              </button>
            </form>
          )}

          {/* Step: Profile (new users only) */}
          {step === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Set Up Your Profile</h2>
                <p className="text-gray-500 mt-1 text-sm">Tell us about your business</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mama Nkechi"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Business Name (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Nkechi Provisions Store"
                    value={businessName}
                    onChange={e => setBusinessName(e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              <button type="submit" disabled={loading || !name.trim()} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                {loading ? 'Saving...' : "Let's Go! 🚀"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-6">
        <p className="text-green-300 text-xs">
          Nigerian traders deserve real tools. 🇳🇬
        </p>
      </div>
    </div>
  )
}
