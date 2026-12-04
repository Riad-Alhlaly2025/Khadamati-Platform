import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, SendHorizontal, MessageCircle, Lock, RefreshCw } from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'
import { ar } from 'date-fns/locale'
import { useLiveShared } from '../lib/useLive'
import { push } from '../lib/push'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useOrderChat } from '../hooks/useOrderChat'
import Avatar from '../components/Avatar'
import StatusBadge from '../components/StatusBadge'
import { Spinner } from '../components/Spinner'

const MAX_LEN = 1000
// لا نُرسل أكثر من تنبيه جوال واحد كل دقيقتين لنفس المحادثة
const PUSH_GAP_MS = 2 * 60 * 1000

function dayLabel(iso) {
  const d = new Date(iso)
  if (isToday(d)) return 'اليوم'
  if (isYesterday(d)) return 'أمس'
  return format(d, 'dd MMMM yyyy', { locale: ar })
}

export default function OrderChat() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { user, signIn } = useAuth()
  const toast = useToast()
  const { data: orders, loading: ordersLoading } = useLiveShared('orders', { order: '-createdAt' })
  const order = (orders || []).find((o) => o.id === orderId)

  const isCustomer = !!order && order.customerId === user?.id
  const isProvider = !!order && order.providerUserId === user?.id
  const isParty = isCustomer || isProvider

  const chat = useOrderChat(isParty ? order : null, user?.id)
  const otherName = isCustomer ? order?.providerName : order?.customerName

  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)
  const lastPush = useRef(0)
  const prevCount = useRef(0)
  const prevFirstId = useRef(null)

  // التمرير للأسفل عند وصول رسالة جديدة (وليس عند تحميل الرسائل الأقدم)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const firstId = chat.messages[0]?.id || null
    const prependedOlder = prevFirstId.current && firstId !== prevFirstId.current && chat.messages.length > prevCount.current
    if (!prependedOlder) el.scrollTop = el.scrollHeight
    prevCount.current = chat.messages.length
    prevFirstId.current = firstId
  }, [chat.messages])

  useEffect(() => {
    const el = scrollRef.current
    if (el && !chat.loading) el.scrollTop = el.scrollHeight
  }, [chat.loading])

  function notifyOther(body) {
    const now = Date.now()
    if (!chat.otherId || now - lastPush.current < PUSH_GAP_MS) return
    lastPush.current = now
    try {
      Promise.resolve(
        push.send(chat.otherId, {
          title: `رسالة جديدة — ${order?.serviceName || 'طلبك'}`,
          body: body.length > 90 ? body.slice(0, 90) + '…' : body,
          url: `#/orders/${orderId}/chat`,
        })
      ).catch((err) => console.error('[خدمتي] فشل تنبيه الرسالة', err))
    } catch (err) {
      console.error('[خدمتي] فشل تنبيه الرسالة', err)
    }
  }

  async function handleSend(e) {
    e?.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    if (!user?.id) {
      toast.info('انتهت الجلسة — سجّل الدخول للمتابعة')
      signIn()
      return
    }
    setSending(true)
    try {
      await chat.send(body.slice(0, MAX_LEN))
      setText('')
      notifyOther(body)
    } catch (err) {
      console.error(err)
      toast.error('تعذّر إرسال الرسالة، حاول مرة أخرى')
    } finally {
      setSending(false)
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  const goBack = () => navigate(`/orders/${orderId}`)

  // الحاوية: شاشة كاملة فوق شريط التنقل على الجوال، وداخل العمود الرئيسي على الكمبيوتر
  const shell = 'fixed inset-0 z-40 md:static md:z-auto md:h-full flex flex-col bg-[#f4f7f5]'

  if (!user) {
    return (
      <div className={shell}>
        <CenterNote icon={Lock} title="سجّل الدخول لفتح المحادثة">
          <button onClick={signIn} className="mt-4 rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm hover:bg-emerald-700">
            تسجيل الدخول
          </button>
        </CenterNote>
      </div>
    )
  }

  if (ordersLoading) {
    return (
      <div className={shell}>
        <div className="flex-1 flex items-center justify-center"><Spinner className="w-8 h-8" /></div>
      </div>
    )
  }

  if (!order || !isParty) {
    return (
      <div className={shell}>
        <CenterNote icon={Lock} title="المحادثة متاحة لطرفي الطلب فقط">
          <button onClick={() => navigate('/orders')} className="mt-4 rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm hover:bg-emerald-700">
            العودة للطلبات
          </button>
        </CenterNote>
      </div>
    )
  }

  // تجميع الرسائل حسب اليوم
  let lastDay = ''

  return (
    <div className={shell} dir="rtl">
      {/* الرأس */}
      <header className="shrink-0 bg-white border-b border-gray-100 pt-[env(safe-area-inset-top,0px)] md:pt-0">
        <div className="max-w-3xl mx-auto w-full flex items-center gap-3 px-3 md:px-6 h-16">
          <button
            onClick={goBack}
            aria-label="رجوع"
            className="w-11 h-11 -ms-1 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-primary"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
          <Avatar name={otherName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-gray-900 truncate">{otherName || '—'}</p>
            <p className="text-xs text-gray-400 truncate">
              {isCustomer ? 'مقدّم الخدمة' : 'العميل'} · {order.serviceName}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>
      </header>

      {/* الرسائل */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-3xl mx-auto w-full px-3 md:px-6 py-4 space-y-1.5">
          <div className="mx-auto mb-3 max-w-sm rounded-2xl bg-white/80 ring-1 ring-emerald-100 px-4 py-2.5 text-center text-[11px] leading-relaxed text-gray-500">
            <Lock className="inline w-3 h-3 me-1 text-primary" />
            محادثة خاصة بهذا الطلب بينك وبين {otherName || 'الطرف الآخر'} فقط — لترتيب الموعد والتفاصيل.
          </div>

          {chat.loading && (
            <div className="py-16 flex justify-center"><Spinner className="w-7 h-7" /></div>
          )}

          {!chat.loading && chat.error && (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{chat.error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white ring-1 ring-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:ring-primary/40"
              >
                <RefreshCw className="w-4 h-4" /> إعادة المحاولة
              </button>
            </div>
          )}

          {!chat.loading && !chat.error && chat.hasOlder && (
            <div className="flex justify-center pb-2">
              <button
                onClick={chat.loadOlder}
                disabled={chat.loadingOlder}
                className="rounded-full bg-white ring-1 ring-gray-200 px-4 py-1.5 text-xs font-semibold text-gray-600 hover:text-primary disabled:opacity-50"
              >
                {chat.loadingOlder ? 'جارٍ التحميل…' : 'عرض الرسائل الأقدم'}
              </button>
            </div>
          )}

          {!chat.loading && !chat.error && chat.messages.length === 0 && (
            <div className="py-14 text-center animate-pop">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 text-primary flex items-center justify-center">
                <MessageCircle className="w-8 h-8" />
              </div>
              <p className="mt-4 font-display font-bold text-gray-800">ابدأ المحادثة</p>
              <p className="mt-1 text-sm text-gray-500">اتفق على الموعد والسعر وأي تفاصيل للخدمة.</p>
            </div>
          )}

          {chat.messages.map((m) => {
            const mine = m.senderId === user.id
            const day = m.createdAt ? dayLabel(m.createdAt) : ''
            const showDay = day && day !== lastDay
            if (showDay) lastDay = day
            return (
              <div key={m.id}>
                {showDay && (
                  <div className="flex justify-center py-2">
                    <span className="rounded-full bg-gray-200/70 px-3 py-0.5 text-[11px] font-semibold text-gray-500">{day}</span>
                  </div>
                )}
                <div className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[80%] md:max-w-[65%] rounded-2xl px-3.5 py-2 shadow-sm ${
                      mine
                        ? 'bg-primary text-white rounded-se-md'
                        : 'bg-white text-gray-800 ring-1 ring-gray-100 rounded-ss-md'
                    }`}
                  >
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{m.content}</p>
                    <p className={`mt-0.5 text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`} dir="ltr">
                      {m.createdAt ? format(new Date(m.createdAt), 'hh:mm a') : ''}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* حقل الكتابة */}
      <form
        onSubmit={handleSend}
        className="shrink-0 bg-white border-t border-gray-100 pt-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)]"
      >
        <div className="max-w-3xl mx-auto w-full px-3 md:px-6 flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={chat.channelId ? 'اكتب رسالتك…' : 'جارٍ تجهيز المحادثة…'}
            disabled={!chat.channelId}
            className="flex-1 resize-none max-h-32 rounded-2xl bg-gray-50 ring-1 ring-gray-200 focus:ring-2 focus:ring-primary/50 outline-none px-4 py-3 text-[15px] leading-snug disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending || !chat.channelId}
            aria-label="إرسال"
            className="w-12 h-12 shrink-0 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm shadow-emerald-600/30 hover:bg-emerald-700 transition disabled:opacity-40"
          >
            {sending ? (
              <Spinner className="w-5 h-5 border-white/40 border-t-white" />
            ) : (
              <SendHorizontal className="w-5 h-5 -scale-x-100" />
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

function CenterNote({ icon: Icon, title, children }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-white ring-1 ring-gray-100 text-primary flex items-center justify-center">
        <Icon className="w-7 h-7" />
      </div>
      <p className="mt-4 font-semibold text-gray-800">{title}</p>
      {children}
    </div>
  )
}
