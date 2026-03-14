/**
 * Owe.ng — Utility Functions
 */

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { DebtStatus } from '@/types'

// ─────────────────────────────────────────
// Tailwind class merger
// ─────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─────────────────────────────────────────
// Nigerian Naira formatter
// ─────────────────────────────────────────

export function formatNaira(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num)
}

// Short format: 45,000 → ₦45k
export function formatNairaShort(amount: number): string {
  if (amount >= 1_000_000) {
    return `₦${(amount / 1_000_000).toFixed(1)}M`
  }
  if (amount >= 1_000) {
    return `₦${(amount / 1_000).toFixed(0)}k`
  }
  return `₦${amount.toFixed(0)}`
}

// ─────────────────────────────────────────
// Date formatting (Nigerian style)
// ─────────────────────────────────────────

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatRelativeTime(date: Date | string): string {
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return formatDate(date)
}

export function isOverdue(dueDate: Date | string | null): boolean {
  if (!dueDate) return false
  return new Date(dueDate) < new Date()
}

// ─────────────────────────────────────────
// Debt status helpers
// ─────────────────────────────────────────

export function getStatusLabel(status: DebtStatus): string {
  const labels: Record<DebtStatus, string> = {
    PENDING: 'Never Paid',
    PARTIAL: 'Part Payment',
    PAID: 'Fully Paid',
    OVERDUE: 'Overdue',
    CANCELLED: 'Cancelled',
  }
  return labels[status]
}

export function getStatusColor(status: DebtStatus): string {
  const colors: Record<DebtStatus, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    PARTIAL: 'bg-blue-100 text-blue-800 border-blue-200',
    PAID: 'bg-green-100 text-green-800 border-green-200',
    OVERDUE: 'bg-red-100 text-red-800 border-red-200',
    CANCELLED: 'bg-gray-100 text-gray-600 border-gray-200',
  }
  return colors[status]
}

// ─────────────────────────────────────────
// Debt calculations
// ─────────────────────────────────────────

export function calculateBalance(amount: number, amountPaid: number): number {
  return Math.max(0, amount - amountPaid)
}

export function calculateProgress(amount: number, amountPaid: number): number {
  if (amount === 0) return 100
  return Math.min(100, Math.round((amountPaid / amount) * 100))
}

// ─────────────────────────────────────────
// Phone validation (Nigerian)
// ─────────────────────────────────────────

export function isValidNigerianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  // 0801..., 0802..., 0803..., 0805..., 0806..., 0807..., 0808..., 0809..., 0810..., etc.
  return /^(0[7-9]\d{9}|234[7-9]\d{9})$/.test(cleaned)
}

// ─────────────────────────────────────────
// Default reminder message
// ─────────────────────────────────────────

export function buildReminderMessage({
  customerName,
  amount,
  businessName,
}: {
  customerName: string
  amount: number
  businessName?: string | null
}): string {
  const business = businessName ?? 'your supplier'
  return `Hello ${customerName}! You have an outstanding balance of ${formatNaira(amount)} with ${business}. Abeg pay when you get chance so we go continue to do business together. Thank you! 🙏`
}
