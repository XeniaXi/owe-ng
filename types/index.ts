/**
 * Owe.ng — Shared TypeScript Types
 */

// ─────────────────────────────────────────
// Auth Types
// ─────────────────────────────────────────

export interface JWTPayload {
  userId: string
  phone: string
  iat?: number
  exp?: number
}

export interface OtpRequest {
  phone: string
}

export interface OtpVerifyRequest {
  phone: string
  code: string
}

export interface AuthResponse {
  token: string
  user: UserProfile
}

// ─────────────────────────────────────────
// User Types
// ─────────────────────────────────────────

export interface UserProfile {
  id: string
  phone: string
  name: string | null
  businessName: string | null
  createdAt: Date
}

// ─────────────────────────────────────────
// Customer Types
// ─────────────────────────────────────────

export interface CustomerWithStats {
  id: string
  name: string
  phone: string
  address: string | null
  notes: string | null
  isBlocked: boolean
  createdAt: Date
  totalDebt: number
  totalPaid: number
  outstandingBalance: number
  debtCount: number
}

export interface CreateCustomerInput {
  name: string
  phone: string
  address?: string
  notes?: string
}

export interface UpdateCustomerInput extends Partial<CreateCustomerInput> {
  isBlocked?: boolean
}

// ─────────────────────────────────────────
// Debt Types
// ─────────────────────────────────────────

export type DebtStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'POS' | 'USSD' | 'MOBILE_MONEY' | 'OTHER'

export interface DebtWithCustomer {
  id: string
  amount: number
  amountPaid: number
  description: string | null
  dueDate: Date | null
  status: DebtStatus
  currency: string
  createdAt: Date
  updatedAt: Date
  customer: {
    id: string
    name: string
    phone: string
  }
}

export interface CreateDebtInput {
  customerId: string
  amount: number
  description?: string
  dueDate?: string
}

export interface CreateDebtWithCustomerInput {
  customerName: string
  customerPhone: string
  amount: number
  description?: string
  dueDate?: string
}

// ─────────────────────────────────────────
// Payment Types
// ─────────────────────────────────────────

export interface RecordPaymentInput {
  amount: number
  method?: PaymentMethod
  notes?: string
}

// ─────────────────────────────────────────
// Reminder Types
// ─────────────────────────────────────────

export type ReminderChannel = 'SMS' | 'WHATSAPP'

export interface SendReminderInput {
  debtId: string
  channel: ReminderChannel
  customMessage?: string
}

// ─────────────────────────────────────────
// Dashboard Types
// ─────────────────────────────────────────

export interface DashboardStats {
  totalOwed: number        // Sum of all outstanding (pending + partial)
  totalCollected: number   // Sum of all payments received
  debtorCount: number      // Unique customers with active debts
  overdueCount: number     // Debts past due date
  recentActivity: RecentActivity[]
}

export interface RecentActivity {
  id: string
  type: 'debt_added' | 'payment_received' | 'reminder_sent'
  customerName: string
  amount?: number
  createdAt: Date
  description: string
}

// ─────────────────────────────────────────
// API Response Types
// ─────────────────────────────────────────

export interface ApiSuccess<T = unknown> {
  success: true
  data: T
  message?: string
}

export interface ApiError {
  success: false
  error: string
  details?: unknown
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError

// ─────────────────────────────────────────
// Filter Types
// ─────────────────────────────────────────

export interface DebtFilters {
  status?: DebtStatus | 'ALL'
  search?: string
  page?: number
  limit?: number
}
