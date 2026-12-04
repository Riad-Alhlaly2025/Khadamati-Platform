import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  ChevronRight,
  Phone,
  MapPin,
  User,
  FileText,
  CalendarClock,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Info,
  MessageCircle,
  ChevronLeft,
} from 'lucide-react'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { useLiveShared } from '../lib/useLive'
import { db } from '../lib/db'
import { push } from '../lib/push'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useServices } from '../hooks/useServices'
import StatusBadge from '../components/StatusBadge'
import { Spinner, FullScreenLoader } from '../components/Spinner'
import MapLink from '../components/MapLink'
import OrderReview from '../components/OrderReview'

const TRANSITIONS = {
  pending: [
    { to: 'in_progress', label: 'بدء التنفيذ', icon: PlayCircle, primary: true },
    { to: 'cancelled', label: 'إلغاء الطلب', icon: XCircle, primary: false },
  ],
  in_progress: [
    { to: 'completed', label: 'إتمام الطلب', icon: CheckCircle2, primary: true },
    { to: 'cancelled', label: 'إلغاء الطلب', icon: XCircle, primary: false },
  ],
  completed: [],
  cancelled: [],
}

export default function OrderDetail() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const toast = useToast()
  const { byId } = useServices()

  const { data: orders, loading } = useLiveShared('orders', { order: '-createdAt' })
  const [updating, setUpdating] = useState(false)

  const order = (orders || []).find((o) => o.id === orderId)

  if (loading) return <FullScreenLoader label="جارٍ تحميل الطلب…" />

  if (!order) {
    return (
      <div className="h-full overflow-y-auto pb-24 md:pb-0">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <p className="text-gray-500">تعذّر العثور على هذا الطلب.</p>
          <button
            onClick={() => navigate('/orders')}
            className="mt-4 rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm"
          >
            العودة للطلبات
          </button>
        </div>
      </div>
    )
  }

  const service = byId(order.serviceId)
  const Icon = service?.icon
  const isProvider = profile?.role === 'provider' && order.providerUserId === user?.id
  const isCustomer = order.customerId === user?.id
  // التقييم متاح للعميل صاحب الطلب بعد اكتماله فقط
  const canReview = isCustomer && order.status === 'completed'
  const createdAt = order.createdAt
    ? format(new Date(order.createdAt), 'dd MMMM yyyy — hh:mm a', { locale: ar })
    : ''

  // إشعار العميل بتغيّر حالة طلبه — لا يُعطّل تحديث الحالة بأي حال
  function notifyCustomer(nextStatus) {
    if (!order?.customerId) return
    const labels = {
      in_progress: 'بدأ تنفيذ طلبك',
      completed: 'تم إتمام طلبك',
      cancelled: 'تم إلغاء طلبك',
    }
    try {
      Promise.resolve(
        push.send(order.customerId, {
          title: labels[nextStatus] || 'تحديث حالة الطلب',
          body: `${order.serviceName || 'خدمة'}${order.providerName ? ' — ' + order.providerName : ''}`,
          url: `#/orders/${order.id}`,
        })
      ).catch((err) => console.error('[خدمتي] فشل إشعار العميل', err))
    } catch (err) {
      console.error('[خدمتي] فشل إشعار العميل', err)
    }
  }

  async function changeStatus(to) {
    setUpdating(true)
    try {
      await db.updateShared('orders', order.id, { status: to })
      toast.success('تم تحديث حالة الطلب')
      notifyCustomer(to)
    } catch (err) {
      console.error(err)
      toast.error('تعذّر تحديث الحالة')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      <div className="max-w-2xl mx-auto w-full px-4 md:px-8 py-5 pb-12">
        <button
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary font-medium"
        >
          <ChevronRight className="w-4 h-4" />
          العودة للطلبات
        </button>

        {/* Header */}
        <div className="mt-3 rounded-3xl bg-white p-6 ring-1 ring-gray-100 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {Icon && (
                <span
                  className={`w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br ${service.gradient} text-white flex items-center justify-center`}
                >
                  <Icon className="w-6 h-6" />
                </span>
              )}
              <div>
                <h1 className="font-display font-black text-xl text-gray-900">{order.serviceName}</h1>
                <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5" />
                  {createdAt}
                </p>
              </div>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="mt-5 space-y-3">
            <DetailRow icon={FileText} label="الوصف" value={order.description} />
            <DetailRow icon={MapPin} label="الموقع" value={order.location} />
            <MapLink order={order} />
            <DetailRow icon={User} label="اسم العميل" value={order.customerName} />
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 px-3.5 py-3">
              <Phone className="w-5 h-5 text-primary shrink-0" />
              <span className="text-sm text-gray-500">هاتف العميل</span>
              <a
                href={`tel:${order.customerPhone}`}
                dir="ltr"
                className="font-semibold text-gray-800 hover:text-primary ms-auto"
              >
                {order.customerPhone || '—'}
              </a>
            </div>
            {!isCustomer && (
              <DetailRow icon={User} label="مقدّم الخدمة" value={order.providerName} />
            )}
          </div>
        </div>

        {/* الدردشة الفورية — لطرفي الطلب فقط */}
        {(isCustomer || isProvider) && (
          <button
            onClick={() => navigate(`/orders/${order.id}/chat`)}
            className="mt-4 w-full flex items-center gap-3 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 p-4 text-white text-start shadow-md shadow-emerald-600/20 hover:shadow-lg hover:-translate-y-0.5 transition"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">
                {isCustomer ? 'دردشة مع مقدّم الخدمة' : 'دردشة مع العميل'}
              </p>
              <p className="text-xs text-white/75 truncate">
                اتفق على الموعد والتفاصيل مع {isCustomer ? order.providerName : order.customerName}
              </p>
            </div>
            <ChevronLeft className="w-5 h-5 shrink-0" />
          </button>
        )}

        {/* Provider contact (for customer) */}
        {isCustomer && (
          <a
            href={`tel:${order.providerPhone || ''}`}
            className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-100 hover:ring-primary/40 transition"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-primary flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-500">التواصل مع مقدّم الخدمة</p>
              <p className="font-semibold text-gray-900">{order.providerName}</p>
            </div>
            <span dir="ltr" className="text-primary font-semibold text-sm">
              {order.providerPhone || ''}
            </span>
          </a>
        )}

        {/* التقييم — يُعرض للجميع إن وُجد، ويظهر نموذج التقييم للعميل بعد اكتمال الطلب */}
        <OrderReview order={order} canReview={canReview} />

        {/* Status actions (provider only) */}
        {isProvider && TRANSITIONS[order.status]?.length > 0 && (
          <div className="mt-5 rounded-3xl bg-white p-5 ring-1 ring-gray-100 shadow-sm">
            <h2 className="font-display font-bold text-gray-900 flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" />
              تحديث الحالة
            </h2>
            <div className="mt-4 space-y-2.5">
              {TRANSITIONS[order.status].map((t) => {
                const TIcon = t.icon
                return (
                  <button
                    key={t.to}
                    disabled={updating}
                    onClick={() => changeStatus(t.to)}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-semibold transition disabled:opacity-50 ${
                      t.primary
                        ? 'bg-primary text-white hover:bg-emerald-700'
                        : 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50'
                    }`}
                  >
                    {updating ? <Spinner className="w-5 h-5 border-white/40 border-t-white" /> : <TIcon className="w-5 h-5" />}
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Read-only note for customer */}
        {isCustomer && (order.status === 'pending' || order.status === 'in_progress') && (
          <p className="mt-4 text-center text-xs text-gray-400">
            {order.status === 'pending'
              ? 'بانتظار قبول مقدّم الخدمة لطلبك.'
              : 'جارٍ تنفيذ الطلب — يمكنك تقييم الخدمة بعد اكتماله.'}
          </p>
        )}
      </div>
    </div>
  )
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-gray-50 px-3.5 py-3">
      <Icon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800 leading-relaxed">{value || '—'}</p>
      </div>
    </div>
  )
}
