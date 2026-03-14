/**
 * Owe.ng — Authentication Utilities
 * JWT tokens + OTP generation
 */

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import type { JWTPayload } from '@/types'

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'owe-ng-dev-secret-please-change-in-production-32chars'
)

const TOKEN_COOKIE = 'owe_ng_token'
const TOKEN_EXPIRY = '30d'

// ─────────────────────────────────────────
// JWT
// ─────────────────────────────────────────

export async function signToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(SECRET)
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET)
    return payload as unknown as JWTPayload
  } catch {
    return null
  }
}

// ─────────────────────────────────────────
// Cookie helpers (Server Components)
// ─────────────────────────────────────────

export async function getTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(TOKEN_COOKIE)?.value ?? null
}

export async function getCurrentUser(): Promise<JWTPayload | null> {
  const token = await getTokenFromCookies()
  if (!token) return null
  return verifyToken(token)
}

// ─────────────────────────────────────────
// API Route helpers
// ─────────────────────────────────────────

export async function getUserFromRequest(req: NextRequest): Promise<JWTPayload | null> {
  // Check Authorization header first
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7)
    return verifyToken(token)
  }

  // Fall back to cookie
  const cookieToken = req.cookies.get(TOKEN_COOKIE)?.value
  if (cookieToken) return verifyToken(cookieToken)

  return null
}

// ─────────────────────────────────────────
// OTP
// ─────────────────────────────────────────

export function generateOtp(length = 6): string {
  // In development with mock provider, always return 123456
  if (process.env.OTP_PROVIDER === 'mock') return '123456'

  const digits = '0123456789'
  let otp = ''
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)]
  }
  return otp
}

export function getOtpExpiryDate(minutes = 10): Date {
  const expiry = new Date()
  expiry.setMinutes(expiry.getMinutes() + minutes)
  return expiry
}

// ─────────────────────────────────────────
// Phone Normalization
// ─────────────────────────────────────────

export function normalizeNigerianPhone(phone: string): string {
  // Strip all non-digits
  const digits = phone.replace(/\D/g, '')

  // 08012345678 → +2348012345678
  if (digits.startsWith('0') && digits.length === 11) {
    return `+234${digits.slice(1)}`
  }

  // 2348012345678 → +2348012345678
  if (digits.startsWith('234') && digits.length === 13) {
    return `+${digits}`
  }

  // Already normalized or other format
  return phone.startsWith('+') ? phone : `+${digits}`
}

export function formatPhoneDisplay(phone: string): string {
  // +2348012345678 → 0801 234 5678
  const normalized = normalizeNigerianPhone(phone)
  if (normalized.startsWith('+234')) {
    const local = '0' + normalized.slice(4)
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
  }
  return phone
}
