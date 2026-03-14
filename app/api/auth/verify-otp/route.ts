/**
 * POST /api/auth/verify-otp
 * Verify OTP and issue JWT token. Creates user if first login.
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { signToken, normalizeNigerianPhone } from '@/lib/auth'
import { apiSuccess, apiError } from '@/lib/api'

const schema = z.object({
  phone: z.string().min(10),
  code: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be numeric'),
  name: z.string().min(2).max(100).optional(),
  businessName: z.string().min(2).max(200).optional(),
})

const TOKEN_COOKIE = 'owe_ng_token'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return apiError(parsed.error.errors[0].message)
    }

    const { phone: rawPhone, code, name, businessName } = parsed.data
    const phone = normalizeNigerianPhone(rawPhone)

    // Find valid OTP session
    const otpSession = await prisma.otpSession.findFirst({
      where: {
        phone,
        used: false,
        expiresAt: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!otpSession) {
      return apiError('OTP don expire. Abeg request a new one.', 400)
    }

    // Max attempts
    if (otpSession.attempts >= 5) {
      return apiError('Too many wrong attempts. Request a new OTP.', 429)
    }

    // Verify code
    if (otpSession.code !== code) {
      // Increment attempts
      await prisma.otpSession.update({
        where: { id: otpSession.id },
        data: { attempts: { increment: 1 } },
      })
      const remaining = 5 - otpSession.attempts - 1
      return apiError(`Wrong OTP code. ${remaining} attempts remaining.`, 400)
    }

    // Mark OTP as used
    await prisma.otpSession.update({
      where: { id: otpSession.id },
      data: { used: true },
    })

    // Find or create user
    let user = await prisma.user.findUnique({ where: { phone } })

    if (!user) {
      user = await prisma.user.create({
        data: {
          phone,
          name: name ?? null,
          businessName: businessName ?? null,
        },
      })
    } else if (name || businessName) {
      // Update profile if provided
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(name && { name }),
          ...(businessName && { businessName }),
        },
      })
    }

    // Issue JWT
    const token = await signToken({ userId: user.id, phone: user.phone })

    // Set HTTP-only cookie
    const response = NextResponse.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          businessName: user.businessName,
          isNewUser: !user.name,
        },
      },
      message: user.name ? `Welcome back, ${user.name}! 👋` : 'Welcome to Owe.ng! 🎉',
    })

    response.cookies.set(TOKEN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    })

    return response
  } catch (error) {
    console.error('[verify-otp] Error:', error)
    return apiError('Something went wrong. Abeg try again.', 500)
  }
}

export async function DELETE() {
  // Logout — clear cookie
  const response = NextResponse.json({ success: true, data: null, message: 'Logged out' })
  response.cookies.set(TOKEN_COOKIE, '', { maxAge: 0 })
  return response
}
