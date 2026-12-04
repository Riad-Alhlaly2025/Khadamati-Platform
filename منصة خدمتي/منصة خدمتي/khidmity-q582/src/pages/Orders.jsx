import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Inbox, SearchX, LogIn } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { useAuth } from '../hooks/useAuth'
import OrderCard from '../components/OrderCard'
import EmptyState from '../components/EmptyState'
import { Spinner } from '../components/Spinner'
import { STATUS_ORDER, statusLabel } from '../data/constants'

export default function Orders() {
  const navigate = useNavigate()
  const { user, profile, signIn } = useAuth()
  const isProvider = profile?.role === 'provider'
  const userId = user?.id || null

  const { data: orders, loading } = useLiveShared('orders', { order: '-createdAt' })

  const [filter, setFilter] = useState('all')

  // آمن مع انتهاء الجلسة: لا نقرأ معرّف مستخدم غير موجود،
  // ولا نُبقي أي صفوف في الذاكرة بعد تسجيل الخروج.
  const mine =
    !userId
      ? []
      : (orders || []).filter((o) =>
          isProvider ? o.providerUserId === userId : o.customerId === userId,
        )

  const counts = { all: mine.length }
  for (const s of STATUS_ORDER) counts[s] = mine.filter((o) => o.status === s).length

  const visible = filter === 'all' ? mine : mine.filter((o) => o.status === filter)

  const tabs = ['all', ...STATUS_ORDER]

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      <div className="max-w-5xl mx-auto w-full px-4 md:px-8 py-5 pb-10">
        <h1 className="font-display font-black text-2xl text-gray-900">
          {isProvider ? 'الطلبات الواردة' : 'طلباتي'}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {isProvider
            ? 'تابع الطلبات القادمة إليك وحدّث حالتها.'
            : 'تابع حالة طلباتك لحظياً.'}
        </p>

        {/* Filter tabs (provider) */}
        {isProvider && (
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === t
                    ? 'bg-primary text-white'
                    : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:ring-primary/40'
                }`}
              >
                {t === 'all' ? 'الكل' : statusLabel(t)}
                <span className={`ms-1.5 text-xs ${filter === t ? 'text-emerald-100' : 'text-gray-400'}`}>
                  {counts[t] || 0}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* List */}
        <div className="mt-5 space-y-3">
          {!userId ? (
            <EmptyState
              icon={LogIn}
              title="سجّل الدخول لعرض طلباتك"
              description="بعد تسجيل الدخول ستظهر هنا طلباتك وحالتها لحظياً."
              action={
                <button
                  onClick={signIn}
                  className="rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm"
                >
                  تسجيل الدخول
                </button>
              }
            />
          ) : loading ? (
            <div className="flex justify-center py-16">
              <Spinner className="w-8 h-8" />
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={filter !== 'all' ? SearchX : isProvider ? Inbox : ClipboardList}
              title={
                filter !== 'all'
                  ? `لا توجد طلبات «${statusLabel(filter)}»`
                  : isProvider
                    ? 'لا توجد طلبات واردة'
                    : 'لا توجد طلبات بعد'
              }
              description={
                filter !== 'all'
                  ? 'جرّب فلتراً آخر.'
                  : isProvider
                    ? 'عندما يرسل العملاء طلبات إليك، ستظهر هنا.'
                    : 'اختر خدمة وابدأ أول طلب لك.'
              }
              action={
                filter === 'all' && !isProvider ? (
                  <button
                    onClick={() => navigate('/')}
                    className="rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm"
                  >
                    تصفّح الخدمات
                  </button>
                ) : null
              }
            />
          ) : (
            visible.map((o) => (
              <OrderCard key={o.id} order={o} onClick={() => navigate(`/orders/${o.id}`)} />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
