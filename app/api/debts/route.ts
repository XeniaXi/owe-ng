/**
 * GET /api/debts   — List debts with filters
 * POST /api/debts  — Create a new debt
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest, normalizeNigerianPhone } from '@/lib/auth'
import { apiSuccess, apiError, apiUnauthorized } from '@/lib/api'

// ─────────────────────────────────────────
// GET — List debts
// ─────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search') ?? ''
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
    const limit = Math.min(50, parseInt(searchParams.get('limit') ?? '20'))
    const customerId = searchParams.get('customerId')

    const where: Parameters<typeof prisma.debt.findMany>[0]['where'] = {
      userId: user.userId,
      ...(status && status !== 'ALL' && { status: status as any }),
      ...(customerId && { customerId }),
      ...(search && {
        customer: {
          name: { contains: search, mode: 'insensitive' },
        },
      }),
    }

    const [debts, total] = await Promise.all([
      prisma.debt.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          payments: { orderBy: { paidAt: 'desc' }, take: 3 },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.debt.count({ where }),
    ])

    return apiSuccess({
      debts: debts.map(d => ({
        ...d,
        amount: Number(d.amount),
        amountPaid: Number(d.amountPaid),
        balance: Number(d.amount) - Number(d.amountPaid),
        payments: d.payments.map(p => ({
          ...p,
          amount: Number(p.amount),
        })),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('[debts GET] Error:', error)
    return apiError('Could not fetch debts.', 500)
  }
}

// ─────────────────────────────────────────
// POST — Create new debt
// ─────────────────────────────────────────

const createDebtSchema = z.object({
  // Customer - either existing ID or new customer details
  customerId: z.string().optional(),
  customerName: z.string().min(2, 'Customer name required').optional(),
  customerPhone: z.string().min(10, 'Customer phone required').optional(),

  // Debt details
  amount: z.number().positive('Amount must be positive'),
  description: z.string().max(500).optional(),
  dueDate: z.string().datetime().optional().nullable(),
}).refine(
  data => data.customerId || (data.customerName && data.customerPhone),
  { message: 'Provide either customerId or customerName + customerPhone' }
)

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const body = await req.json()
    const parsed = createDebtSchema.safeParse(body)

    if (!parsed.success) {
      return apiError(parsed.error.errors[0].message)
    }

    const data = parsed.data
    let customerId = data.customerId

    // Create or find customer if no ID provided
    if (!customerId) {
      const phone = normalizeNigerianPhone(data.customerPhone!)

      // Upsert customer (find by phone for this user)
      const customer = await prisma.customer.upsert({
        where: {
          userId_phone: { userId: user.userId, phone },
        },
        update: { name: data.customerName! }, // Update name if they exist
        create: {
          userId: user.userId,
          name: data.customerName!,
          phone,
        },
      })
      customerId = customer.id
    } else {
      // Verify customer belongs to this user
      const customer = await prisma.customer.findFirst({
        where: { id: customerId, userId: user.userId },
      })
      if (!customer) return apiError('Customer not found.', 404)
    }

    const debt = await prisma.debt.create({
      data: {
        userId: user.userId,
        customerId,
        amount: data.amount,
        description: data.description,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status: 'PENDING',
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
      },
    })

    return apiSuccess(
      {
        ...debt,
        amount: Number(debt.amount),
        amountPaid: Number(debt.amountPaid),
        balance: Number(debt.amount),
      },
      `Debt of ₦${data.amount.toLocaleString()} added for ${debt.customer.name}`,
      201
    )
  } catch (error) {
    console.error('[debts POST] Error:', error)
    return apiError('Could not create debt. Try again.', 500)
  }
}
