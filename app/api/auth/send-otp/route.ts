/**
 * POST /api/auth/send-otp
 * Send OTP to phone number via SMS (Termii) or WhatsApp
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { generateOtp, getOtpExpiryDate, normalizeNigerianPhone } from '@/lib/auth'
import { sendOtpSms } from '@/services/termii'
import { apiSuccess, apiError } from '@/lib/api'

const schema = z.object({
  phone: z.string().min(10, 'Phone number too short').max(15),
  channel: z.enum(['sms', 'whatsapp']).default('sms'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return apiError('Invalid input: ' + parsed.error.errors[0].message)
    }

    const { phone: rawPhone, channel } = parsed.data
    const phone = normalizeNigerianPhone(rawPhone)

    // Rate limiting: max 3 OTPs per phone per 10 minutes
    const recentOtps = await prisma.otpSession.count({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
      },
    })

    if (recentOtps >= 3) {
      return apiError('Too many OTP requests. Wait 10 minutes before trying again.', 429)
    }

    const code = generateOtp(6)
    const expiresAt = getOtpExpiryDate(10)

    // Save OTP session
    await prisma.otpSession.create({
      data: {
        phone,
        code,
        expiresAt,
      },
    })

    // Send OTP
    let sendResult
    if (channel === 'whatsapp') {
      const { sendOtpWhatsApp } = await import('@/services/whatsapp')
      sendResult = await sendOtpWhatsApp(phone, code)
    } else {
      sendResult = await sendOtpSms({ to: phone, otpCode: code })
    }

    if (!sendResult.success) {
      return apiError('Failed to send OTP. Please try again.', 503)
    }

    // In mock mode, return the code for easy testing
    const isDev = process.env.OTP_PROVIDER === 'mock'

    return apiSuccess(
      {
        phone,
        channel,
        ...(isDev && { _devCode: code }), // Only in development!
      },
      isDev
        ? `OTP sent (DEV MODE — code is ${code})`
        : `OTP sent to your ${channel === 'whatsapp' ? 'WhatsApp' : 'phone'}`,
      200
    )
  } catch (error) {
    console.error('[send-otp] Error:', error)
    return apiError('Something went wrong. Abeg try again.', 500)
  }
}
