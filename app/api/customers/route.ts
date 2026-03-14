/**
 * GET  /api/customers  — List all customers with debt stats
 * POST /api/customers  — Create a new customer
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest, normalizeNigerianPhone } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized } from '@/lib/api'

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search') ?? ''

    const customers = await prisma.customer.findMany({
      where: {
        userId: user.userId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
          ],
        }),
      },
      include: {
        debts: {
          where: { status: { in: ['PENDING', 'PARTIAL'] } },
          select: { amount: true, amountPaid: true, status: true },
        },
        _count: { select: { debts: true } },
      },
      orderBy: { name: 'asc' },
    })

    const enriched = customers.map(c => {
      const totalDebt = c.debts.reduce((sum, d) => sum + Number(d.amount), 0)
      const totalPaid = c.debts.reduce((sum, d) => sum + Number(d.amountPaid), 0)
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        address: c.address,
        notes: c.notes,
        isBlocked: c.isBlocked,
        createdAt: c.createdAt,
        debtCount: c._count.debts,
        totalDebt,
        totalPaid,
        outstandingBalance: totalDebt - totalPaid,
      }
    })

    return apiSuccess(enriched)
  } catch (error) {
    console.error('[customers GET] Error:', error)
    return apiError('Could not fetch customers.', 500)
  }
}

const createCustomerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().min(10, 'Phone number required'),
  address: z.string().max(300).optional(),
  notes: z.string().max(500).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const body = await req.json()
    const parsed = createCustomerSchema.safeParse(body)
    if (!parsed.success) return apiError(parsed.error.errors[0].message)

    const phone = normalizeNigerianPhone(parsed.data.phone)

    // Check for duplicate
    const existing = await prisma.customer.findUnique({
      where: { userId_phone: { userId: user.userId, phone } },
    })

    if (existing) {
      return apiError(`You don already get this customer (${existing.name}) with this number.`, 409)
    }

    const customer = await prisma.customer.create({
      data: {
        userId: user.userId,
        name: parsed.data.name,
        phone,
        address: parsed.data.address,
        notes: parsed.data.notes,
      },
    })

    return apiSuccess(customer, `${customer.name} added as new customer`, 201)
  } catch (error) {
    console.error('[customers POST] Error:', error)
    return apiError('Could not create customer.', 500)
  }
}
