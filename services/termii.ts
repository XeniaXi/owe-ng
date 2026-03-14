/**
 * Owe.ng — Termii SMS Service
 * https://termii.com/docs
 *
 * Handles OTP delivery and debt reminder SMS via Termii Nigeria.
 * Set OTP_PROVIDER=mock in .env to bypass in development.
 */

export interface TermiiSendSmsParams {
  to: string    // Phone number with country code e.g. +2348012345678
  message: string
  channel?: 'generic' | 'dnd' | 'whatsapp' | 'email'
}

export interface TermiiOtpParams {
  to: string
  otpCode: string
}

export interface TermiiResponse {
  success: boolean
  messageId?: string
  message?: string
  error?: string
}

// ─────────────────────────────────────────
// Core HTTP client
// ─────────────────────────────────────────

async function termiiRequest<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const baseUrl = process.env.TERMII_BASE_URL ?? 'https://api.ng.termii.com/api'
  const apiKey = process.env.TERMII_API_KEY

  if (!apiKey) {
    throw new Error('TERMII_API_KEY is not configured')
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      api_key: apiKey,
      ...body,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Termii API error ${response.status}: ${errorText}`)
  }

  return response.json() as Promise<T>
}

// ─────────────────────────────────────────
// Send generic SMS
// ─────────────────────────────────────────

export async function sendSms(params: TermiiSendSmsParams): Promise<TermiiResponse> {
  // Mock mode for development
  if (process.env.OTP_PROVIDER === 'mock' || process.env.NODE_ENV === 'test') {
    console.log(`[TERMII MOCK] SMS to ${params.to}: "${params.message}"`)
    return { success: true, messageId: `mock_${Date.now()}` }
  }

  try {
    interface TermiiApiResponse {
      message_id?: string
      code?: string
      message?: string
    }

    const result = await termiiRequest<TermiiApiResponse>('/sms/send', {
      to: params.to,
      from: process.env.TERMII_SENDER_ID ?? 'OweNG',
      sms: params.message,
      type: 'plain',
      channel: params.channel ?? 'generic',
    })

    return {
      success: true,
      messageId: result.message_id,
      message: 'SMS sent successfully',
    }
  } catch (error) {
    console.error('[TERMII] Send SMS failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send SMS',
    }
  }
}

// ─────────────────────────────────────────
// Send OTP via SMS
// ─────────────────────────────────────────

export async function sendOtpSms(params: TermiiOtpParams): Promise<TermiiResponse> {
  const message = `Your Owe.ng verification code is: ${params.otpCode}. This code expires in 10 minutes. Do not share with anyone.`

  return sendSms({
    to: params.to,
    message,
    channel: 'dnd', // DND channel bypasses Do-Not-Disturb lists in Nigeria
  })
}

// ─────────────────────────────────────────
// Send debt reminder SMS
// ─────────────────────────────────────────

export async function sendDebtReminderSms({
  to,
  customerName,
  amount,
  businessName,
}: {
  to: string
  customerName: string
  amount: number
  businessName?: string
}): Promise<TermiiResponse> {
  const naira = new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount)

  const message = `Hello ${customerName}! You have an outstanding balance of ${naira} with ${businessName ?? 'your supplier'}. Abeg pay when you get chance. Thank you! - Powered by Owe.ng`

  return sendSms({
    to,
    message,
    channel: 'generic',
  })
}

// ─────────────────────────────────────────
// Verify OTP (Termii also has verification endpoints)
// ─────────────────────────────────────────

export async function verifyOtpWithTermii(phone: string, pinId: string, pin: string): Promise<boolean> {
  if (process.env.OTP_PROVIDER === 'mock') return true

  try {
    interface TermiiVerifyResponse {
      verified?: boolean
      msisdn?: string
    }

    const result = await termiiRequest<TermiiVerifyResponse>('/sms/otp/verify', {
      pin_id: pinId,
      pin,
    })
    return result.verified === true
  } catch {
    return false
  }
}
