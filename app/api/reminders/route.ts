/**
 * POST /api/reminders
 * Send a debt reminder via SMS or WhatsApp to a customer
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized, apiNotFound } from '@/lib/api'
import { sendDebtReminderSms } from '@/services/termii'
import { sendDebtReminderWhatsApp } from '@/services/whatsapp'
import { buildReminderMessage } from '@/lib/utils'

const reminderSchema = z.object({
  debtId: z.string().min(1, 'Debt ID required'),
  channel: z.enum(['SMS', 'WHATSAPP']),
  customMessage: z.string().max(500).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const body = await req.json()
    const parsed = reminderSchema.safeParse(body)
    if (!parsed.success) return apiError(parsed.error.errors[0].message)

    const { debtId, channel, customMessage } = parsed.data

    // Fetch the debt with customer and user info
    const debt = await prisma.debt.findFirst({
      where: { id: debtId, userId: user.userId },
      include: {
        customer: true,
        user: { select: { businessName: true, name: true } },
      },
    })

    if (!debt) return apiNotFound('Debt')

    if (debt.status === 'PAID') {
      return apiError('Abeg no send reminder for debt wey don pay. Customer go vex! 😄')
    }

    if (debt.status === 'CANCELLED') {
      return apiError('This debt don cancel. No need for reminder.')
    }

    const balance = Number(debt.amount) - Number(debt.amountPaid)
    const businessName = debt.user.businessName ?? debt.user.name ?? undefined
    const message = customMessage ?? buildReminderMessage({
      customerName: debt.customer.name,
      amount: balance,
      businessName,
    })

    // Send via chosen channel
    let sendResult
    if (channel === 'WHATSAPP') {
      sendResult = await sendDebtReminderWhatsApp({
        to: debt.customer.phone,
        customerName: debt.customer.name,
        amount: balance,
        businessName,
      })
    } else {
      sendResult = await sendDebtReminderSms({
        to: debt.customer.phone,
        customerName: debt.customer.name,
        amount: balance,
        businessName,
      })
    }

    // Log the reminder regardless of outcome
    const log = await prisma.reminderLog.create({
      data: {
        channel,
        message,
        status: sendResult.success ? 'SENT' : 'FAILED',
        providerRef: sendResult.messageId,
        error: sendResult.error,
        sentAt: sendResult.success ? new Date() : null,
        debtId,
        customerId: debt.customerId,
      },
    })

    if (!sendResult.success) {
      return apiError(`Reminder failed to send: ${sendResult.error}`, 503)
    }

    return apiSuccess(
      { logId: log.id, channel, messageId: sendResult.messageId },
      `Reminder don send to ${debt.customer.name} via ${channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'} ✅`
    )
  } catch (error) {
    console.error('[reminders POST] Error:', error)
    return apiError('Could not send reminder. Try again.', 500)
  }
}

// GET — List reminder history for a debt
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { searchParams } = new URL(req.url)
    const debtId = searchParams.get('debtId')

    if (!debtId) return apiError('debtId parameter required')

    // Verify debt ownership
    const debt = await prisma.debt.findFirst({ where: { id: debtId, userId: user.userId } })
    if (!debt) return apiNotFound('Debt')

    const logs = await prisma.reminderLog.findMany({
      where: { debtId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    return apiSuccess(logs)
  } catch (error) {
    console.error('[reminders GET] Error:', error)
    return apiError('Could not fetch reminder history.', 500)
  }
}
