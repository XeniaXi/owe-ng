import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import BottomNav from '@/components/BottomNav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="pb-24">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
