/**
 * POST /api/debts/[id]/payment
 * Record a payment (full or partial) against a debt
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized, apiNotFound } from '@/lib/api'

const paymentSchema = z.object({
  amount: z.number().positive('Payment amount must be positive'),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'POS', 'USSD', 'MOBILE_MONEY', 'OTHER']).default('CASH'),
  notes: z.string().max(300).optional(),
  paidAt: z.string().datetime().optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const debt = await prisma.debt.findFirst({
      where: { id, userId: user.userId },
      include: { customer: { select: { name: true } } },
    })

    if (!debt) return apiNotFound('Debt')

    if (debt.status === 'PAID') {
      return apiError('This debt don already pay finish! 🎉')
    }

    if (debt.status === 'CANCELLED') {
      return apiError('This debt don cancel. Cannot add payment.')
    }

    const body = await req.json()
    const parsed = paymentSchema.safeParse(body)
    if (!parsed.success) return apiError(parsed.error.errors[0].message)

    const { amount, method, notes, paidAt } = parsed.data

    const currentPaid = Number(debt.amountPaid)
    const totalAmount = Number(debt.amount)
    const maxPayable = totalAmount - currentPaid

    // Cap payment at remaining balance
    const paymentAmount = Math.min(amount, maxPayable)
    const newAmountPaid = currentPaid + paymentAmount
    const isFullyPaid = newAmountPaid >= totalAmount

    // Create payment record + update debt atomically
    const [payment, updatedDebt] = await prisma.$transaction([
      prisma.payment.create({
        data: {
          debtId: id,
          amount: paymentAmount,
          method,
          notes,
          paidAt: paidAt ? new Date(paidAt) : new Date(),
        },
      }),
      prisma.debt.update({
        where: { id },
        data: {
          amountPaid: newAmountPaid,
          status: isFullyPaid ? 'PAID' : 'PARTIAL',
        },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
        },
      }),
    ])

    const balance = totalAmount - newAmountPaid
    const message = isFullyPaid
      ? `🎉 ${debt.customer.name} don pay everything! Debt cleared!`
      : `Payment of ₦${paymentAmount.toLocaleString()} recorded. ₦${balance.toLocaleString()} still remaining.`

    return apiSuccess(
      {
        payment: { ...payment, amount: Number(payment.amount) },
        debt: {
          ...updatedDebt,
          amount: Number(updatedDebt.amount),
          amountPaid: Number(updatedDebt.amountPaid),
          balance,
        },
        isFullyPaid,
      },
      message,
      201
    )
  } catch (error) {
    console.error('[payment POST] Error:', error)
    return apiError('Could not record payment. Try again.', 500)
  }
}
