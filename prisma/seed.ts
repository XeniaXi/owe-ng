/**
 * Owe.ng — Database Seed
 * Creates demo data for development testing
 */

import { PrismaClient, DebtStatus, PaymentMethod, ReminderChannel, ReminderStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Owe.ng database...')

  // Create demo trader
  const trader = await prisma.user.upsert({
    where: { phone: '+2348012345678' },
    update: {},
    create: {
      phone: '+2348012345678',
      name: 'Mama Nkechi',
      businessName: 'Nkechi Provisions Store',
    },
  })

  console.log(`✅ Trader created: ${trader.businessName}`)

  // Create demo customers
  const customers = await Promise.all([
    prisma.customer.upsert({
      where: { userId_phone: { userId: trader.id, phone: '+2348098765432' } },
      update: {},
      create: {
        userId: trader.id,
        name: 'Chukwuemeka Obi',
        phone: '+2348098765432',
        address: 'No 5, Market Road, Aba',
        notes: 'Runs provisions stall in section B',
      },
    }),
    prisma.customer.upsert({
      where: { userId_phone: { userId: trader.id, phone: '+2347034567890' } },
      update: {},
      create: {
        userId: trader.id,
        name: 'Fatima Bello',
        phone: '+2347034567890',
        address: 'Kano Road, Jos',
      },
    }),
    prisma.customer.upsert({
      where: { userId_phone: { userId: trader.id, phone: '+2348155667788' } },
      update: {},
      create: {
        userId: trader.id,
        name: 'Sunday Adeyemi',
        phone: '+2348155667788',
        notes: 'Good customer, always pays eventually',
      },
    }),
  ])

  console.log(`✅ ${customers.length} customers created`)

  // Create demo debts
  const now = new Date()
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const debt1 = await prisma.debt.create({
    data: {
      userId: trader.id,
      customerId: customers[0].id,
      amount: 45000,
      amountPaid: 20000,
      description: 'Bags of rice (5 bags x 9,000)',
      status: DebtStatus.PARTIAL,
      dueDate: nextWeek,
      createdAt: twoWeeksAgo,
    },
  })

  await prisma.payment.create({
    data: {
      debtId: debt1.id,
      amount: 20000,
      method: PaymentMethod.CASH,
      notes: 'Part payment received at market',
      paidAt: oneWeekAgo,
    },
  })

  const debt2 = await prisma.debt.create({
    data: {
      userId: trader.id,
      customerId: customers[1].id,
      amount: 15500,
      description: 'Groundnut oil (3 kegs)',
      status: DebtStatus.PENDING,
      dueDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // overdue
      createdAt: oneWeekAgo,
    },
  })

  const debt3 = await prisma.debt.create({
    data: {
      userId: trader.id,
      customerId: customers[2].id,
      amount: 8000,
      amountPaid: 8000,
      description: 'Tomato paste (carton) + Maggi cubes',
      status: DebtStatus.PAID,
      createdAt: twoWeeksAgo,
    },
  })

  await prisma.payment.create({
    data: {
      debtId: debt3.id,
      amount: 8000,
      method: PaymentMethod.BANK_TRANSFER,
      notes: 'Full payment via Opay',
      paidAt: oneWeekAgo,
    },
  })

  // Add reminder log
  await prisma.reminderLog.create({
    data: {
      channel: ReminderChannel.WHATSAPP,
      message: 'Hello Fatima! This is a reminder that you owe ₦15,500 for groundnut oil. Please pay when you can. Thank you — Mama Nkechi',
      status: ReminderStatus.SENT,
      debtId: debt2.id,
      customerId: customers[1].id,
      sentAt: now,
    },
  })

  console.log('✅ Demo debts and payments created')
  console.log('\n🎉 Seed complete! Demo data ready.')
  console.log(`   Trader phone: +2348012345678`)
  console.log(`   Use any 6-digit OTP in development mode`)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
