/**
 * GET    /api/customers/[id]  — Customer profile + full debt history
 * PATCH  /api/customers/[id]  — Update customer
 * DELETE /api/customers/[id]  — Delete customer (and their debts)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized, apiNotFound } from '@/lib/api'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params

    const customer = await prisma.customer.findFirst({
      where: { id, userId: user.userId },
      include: {
        debts: {
          include: {
            payments: { orderBy: { paidAt: 'desc' } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!customer) return apiNotFound('Customer')

    // Compute summary stats
    const allDebts = customer.debts
    const activeDebts = allDebts.filter(d => d.status === 'PENDING' || d.status === 'PARTIAL')
    const totalDebt = activeDebts.reduce((s, d) => s + Number(d.amount), 0)
    const totalPaid = activeDebts.reduce((s, d) => s + Number(d.amountPaid), 0)

    return apiSuccess({
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
        notes: customer.notes,
        isBlocked: customer.isBlocked,
        createdAt: customer.createdAt,
      },
      stats: {
        totalDebt,
        totalPaid,
        outstandingBalance: totalDebt - totalPaid,
        debtCount: allDebts.length,
        activeDebtCount: activeDebts.length,
        paidDebtCount: allDebts.filter(d => d.status === 'PAID').length,
      },
      debts: allDebts.map(d => ({
        ...d,
        amount: Number(d.amount),
        amountPaid: Number(d.amountPaid),
        balance: Number(d.amount) - Number(d.amountPaid),
        payments: d.payments.map(p => ({ ...p, amount: Number(p.amount) })),
      })),
    })
  } catch (error) {
    console.error('[customer GET] Error:', error)
    return apiError('Could not fetch customer profile.', 500)
  }
}

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  address: z.string().max(300).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  isBlocked: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const existing = await prisma.customer.findFirst({ where: { id, userId: user.userId } })
    if (!existing) return apiNotFound('Customer')

    const body = await req.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) return apiError(parsed.error.errors[0].message)

    const updated = await prisma.customer.update({
      where: { id },
      data: parsed.data,
    })

    return apiSuccess(updated, 'Customer updated')
  } catch (error) {
    console.error('[customer PATCH] Error:', error)
    return apiError('Could not update customer.', 500)
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { id } = await params
    const existing = await prisma.customer.findFirst({ where: { id, userId: user.userId } })
    if (!existing) return apiNotFound('Customer')

    // This will cascade-delete debts, payments, reminder logs
    await prisma.customer.delete({ where: { id } })

    return apiSuccess(null, `${existing.name} removed from your customer list`)
  } catch (error) {
    console.error('[customer DELETE] Error:', error)
    return apiError('Could not delete customer.', 500)
  }
}
