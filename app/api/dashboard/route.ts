/**
 * GET /api/dashboard
 * Trader's dashboard stats and recent activity
 */

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { apiSuccess, apiUnauthorized, apiError } from '@/lib/api'

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) return apiUnauthorized()

    const userId = user.userId

    // Parallel queries for speed
    const [
      pendingDebts,
      partialDebts,
      overdueDebts,
      totalPaidResult,
      recentDebts,
      recentPayments,
    ] = await Promise.all([
      // Total pending
      prisma.debt.aggregate({
        where: { userId, status: 'PENDING' },
        _sum: { amount: true, amountPaid: true },
        _count: true,
      }),

      // Total partial
      prisma.debt.aggregate({
        where: { userId, status: 'PARTIAL' },
        _sum: { amount: true, amountPaid: true },
        _count: true,
      }),

      // Overdue count
      prisma.debt.count({
        where: {
          userId,
          status: { in: ['PENDING', 'PARTIAL'] },
          dueDate: { lt: new Date() },
        },
      }),

      // Total collected (all payments ever)
      prisma.payment.aggregate({
        where: { debt: { userId } },
        _sum: { amount: true },
      }),

      // Recent 5 debts
      prisma.debt.findMany({
        where: { userId },
        include: { customer: { select: { id: true, name: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),

      // Recent 5 payments
      prisma.payment.findMany({
        where: { debt: { userId } },
        include: {
          debt: {
            include: { customer: { select: { id: true, name: true } } },
          },
        },
        orderBy: { paidAt: 'desc' },
        take: 5,
      }),
    ])

    const pendingAmount = Number(pendingDebts._sum.amount ?? 0)
    const partialAmount = Number(partialDebts._sum.amount ?? 0) - Number(partialDebts._sum.amountPaid ?? 0)
    const totalOwed = pendingAmount + partialAmount
    const totalCollected = Number(totalPaidResult._sum.amount ?? 0)
    const debtorCount = pendingDebts._count + partialDebts._count

    // Build activity feed
    type Activity = {
      id: string
      type: 'debt_added' | 'payment_received'
      customerName: string
      amount: number
      createdAt: Date
      description: string
    }

    const activity: Activity[] = [
      ...recentDebts.map(d => ({
        id: `debt_${d.id}`,
        type: 'debt_added' as const,
        customerName: d.customer.name,
        amount: Number(d.amount),
        createdAt: d.createdAt,
        description: d.description ?? 'Debt recorded',
      })),
      ...recentPayments.map(p => ({
        id: `pay_${p.id}`,
        type: 'payment_received' as const,
        customerName: p.debt.customer.name,
        amount: Number(p.amount),
        createdAt: p.paidAt,
        description: p.notes ?? 'Payment received',
      })),
    ]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 8)

    return apiSuccess({
      totalOwed,
      totalCollected,
      debtorCount,
      overdueCount: overdueDebts,
      recentActivity: activity,
    })
  } catch (error) {
    console.error('[dashboard] Error:', error)
    return apiError('Could not load dashboard. Try again.', 500)
  }
}
