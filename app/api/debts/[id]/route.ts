/**
 * GET    /api/debts/[id]  — Get single debt
 * PATCH  /api/debts/[id]  — Update debt
 * DELETE /api/debts/[id]  — Cancel debt
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized, apiNotFound } from '@/lib/api'

async function getDebt(id: string, userId: string) {
  return prisma.debt.findFirst({
    where: { id, userId },
    include: {
      customer: true,
      payments: { orderBy: { paidAt: 'desc' } },
      reminderLogs: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  })
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const debt = await getDebt(id, user.userId)
    if (!debt) return apiNotFound('Debt')

    return apiSuccess({
      ...debt,
      amount: Number(debt.amount),
      amountPaid: Number(debt.amountPaid),
      balance: Number(debt.amount) - Number(debt.amountPaid),
      payments: debt.payments.map(p => ({ ...p, amount: Number(p.amount) })),
    })
  } catch (error) {
    console.error('[debt GET] Error:', error)
    return apiError('Could not fetch debt.', 500)
  }
}

const updateDebtSchema = z.object({
  description: z.string().max(500).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  status: z.enum(['PENDING', 'PARTIAL', 'PAID', 'CANCELLED']).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const debt = await prisma.debt.findFirst({ where: { id, userId: user.userId } })
    if (!debt) return apiNotFound('Debt')

    const body = await req.json()
    const parsed = updateDebtSchema.safeParse(body)
    if (!parsed.success) return apiError(parsed.error.errors[0].message)

    const updated = await prisma.debt.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.dueDate !== undefined && {
          dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
        }),
      },
      include: { customer: { select: { id: true, name: true, phone: true } } },
    })

    return apiSuccess({
      ...updated,
      amount: Number(updated.amount),
      amountPaid: Number(updated.amountPaid),
      balance: Number(updated.amount) - Number(updated.amountPaid),
    })
  } catch (error) {
    console.error('[debt PATCH] Error:', error)
    return apiError('Could not update debt.', 500)
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const debt = await prisma.debt.findFirst({ where: { id, userId: user.userId } })
    if (!debt) return apiNotFound('Debt')

    // Soft cancel instead of hard delete
    await prisma.debt.update({
      where: { id },
      data: { status: 'CANCELLED' },
    })

    return apiSuccess(null, 'Debt cancelled successfully')
  } catch (error) {
    console.error('[debt DELETE] Error:', error)
    return apiError('Could not cancel debt.', 500)
  }
}
