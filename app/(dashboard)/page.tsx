/**
 * Dashboard — /dashboard
 * Main screen: stats overview + recent activity
 */

import { Suspense } from 'react'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatNaira, formatNairaShort, formatRelativeTime, getStatusColor, getStatusLabel } from '@/lib/utils'
import { TrendingUp, Users, AlertTriangle, Plus, ChevronRight, Bell } from 'lucide-react'

async function getDashboardData(userId: string) {
  const [pendingAgg, partialAgg, overdueCount, recentPayments, recentDebts] = await Promise.all([
    prisma.debt.aggregate({
      where: { userId, status: 'PENDING' },
      _sum: { amount: true, amountPaid: true },
      _count: true,
    }),
    prisma.debt.aggregate({
      where: { userId, status: 'PARTIAL' },
      _sum: { amount: true, amountPaid: true },
      _count: true,
    }),
    prisma.debt.count({
      where: { userId, status: { in: ['PENDING', 'PARTIAL'] }, dueDate: { lt: new Date() } },
    }),
    prisma.payment.findMany({
      where: { debt: { userId } },
      include: { debt: { include: { customer: { select: { name: true } } } } },
      orderBy: { paidAt: 'desc' },
      take: 4,
    }),
    prisma.debt.findMany({
      where: { userId },
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ])

  const totalOwed =
    Number(pendingAgg._sum.amount ?? 0) +
    (Number(partialAgg._sum.amount ?? 0) - Number(partialAgg._sum.amountPaid ?? 0))
  const debtorCount = pendingAgg._count + partialAgg._count

  return { totalOwed, debtorCount, overdueCount, recentPayments, recentDebts }
}

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) return null

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  const { totalOwed, debtorCount, overdueCount, recentPayments, recentDebts } =
    await getDashboardData(user.userId)

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="bg-[#1A5C2A] px-5 pt-12 pb-8">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-green-300 text-sm">{greeting()},</p>
            <h1 className="text-white text-xl font-bold">
              {dbUser?.name ?? dbUser?.businessName ?? 'Trader'} 👋
            </h1>
          </div>
          <Link
            href="/debts/new"
            className="flex items-center gap-1.5 bg-[#FFC107] text-gray-900 font-semibold text-sm px-4 py-2 rounded-xl shadow-sm active:scale-95 transition-transform"
          >
            <Plus size={16} />
            Add Debt
          </Link>
        </div>

        {/* Main balance card */}
        <div className="mt-6 bg-white/10 backdrop-blur-sm rounded-2xl p-5">
          <p className="text-green-200 text-sm font-medium">Total People Owe You</p>
          <p className="text-white text-4xl font-bold mt-1 tracking-tight">
            {formatNaira(totalOwed)}
          </p>
          {overdueCount > 0 && (
            <div className="flex items-center gap-1.5 mt-3">
              <AlertTriangle size={14} className="text-[#FFC107]" />
              <span className="text-yellow-300 text-xs font-medium">
                {overdueCount} debt{overdueCount > 1 ? 's' : ''} overdue
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="px-4 -mt-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="card flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
              <Users size={20} className="text-[#1A5C2A]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{debtorCount}</p>
              <p className="text-xs text-gray-500">People Owing</p>
            </div>
          </div>

          <div className="card flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{overdueCount}</p>
              <p className="text-xs text-gray-500">Overdue</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="px-4 mt-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { href: '/debts/new', icon: '➕', label: 'Add Debt', color: 'bg-green-50' },
            { href: '/debts', icon: '📋', label: 'View Debts', color: 'bg-blue-50' },
            { href: '/customers', icon: '👥', label: 'Customers', color: 'bg-purple-50' },
          ].map(item => (
            <Link key={item.href} href={item.href}>
              <div className={`${item.color} rounded-2xl p-3 text-center active:scale-95 transition-transform`}>
                <div className="text-2xl mb-1">{item.icon}</div>
                <p className="text-xs font-semibold text-gray-700">{item.label}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent debts */}
      <div className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-gray-900 text-lg">Recent Debts</h2>
          <Link href="/debts" className="text-[#1A5C2A] text-sm font-medium flex items-center gap-0.5">
            See all <ChevronRight size={14} />
          </Link>
        </div>

        <div className="space-y-2">
          {recentDebts.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-4xl mb-3">📭</p>
              <p className="text-gray-500 font-medium">No debts yet</p>
              <p className="text-gray-400 text-sm mt-1">Tap "Add Debt" to record your first</p>
            </div>
          ) : (
            recentDebts.map(debt => (
              <Link key={debt.id} href={`/debts/${debt.id}`}>
                <div className="card flex items-center gap-3 active:scale-[0.99] transition-transform">
                  <div className="w-10 h-10 rounded-full bg-[#1A5C2A] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {debt.customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{debt.customer.name}</p>
                    <p className="text-xs text-gray-400">{formatRelativeTime(debt.createdAt)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-gray-900 text-sm">{formatNairaShort(Number(debt.amount))}</p>
                    <span className={`badge text-xs ${getStatusColor(debt.status)}`}>
                      {getStatusLabel(debt.status)}
                    </span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Recent payments */}
      {recentPayments.length > 0 && (
        <div className="px-4 mt-6 mb-4">
          <h2 className="font-bold text-gray-900 text-lg mb-3">Recent Payments</h2>
          <div className="space-y-2">
            {recentPayments.map(payment => (
              <div key={payment.id} className="card flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-2xl flex-shrink-0">
                  ✅
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{payment.debt.customer.name}</p>
                  <p className="text-xs text-gray-400">{formatRelativeTime(payment.paidAt)}</p>
                </div>
                <p className="font-bold text-[#1A5C2A] text-sm flex-shrink-0">
                  +{formatNairaShort(Number(payment.amount))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
