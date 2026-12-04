import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Phone,
  MapPin,
  BadgeCheck,
  User,
  FileText,
  Send,
  LogIn,
  CheckCircle2,
  LocateFixed,
  X,
  Star,
  Banknote,
  Eye,
  ImagePlus,
  Heart,
  Images,
  Sparkles,
} from 'lucide-react'
import { db } from '../lib/db'
import { email } from '../lib/email'
import { push } from '../lib/push'
import { maps } from '../lib/maps'
import { coordsText, googleMapsUrl } from '../geo'
import { regionOf } from '../data/regions'
import { useAuth } from '../hooks/useAuth'
import { useServices } from '../hooks/useServices'
import { useToast } from '../hooks/useToast'
import Avatar from '../components/Avatar'
import { Spinner, FullScreenLoader } from '../components/Spinner'
import { Stars } from '../components/RatingStars'
import ProviderPortfolio from '../components/ProviderPortfolio'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import { useProviderRatings } from '../hooks/useProviderRatings'
import { useShowcase, saveShowcasePhoto, useMedia } from '../hooks/useProviderPortfolio'
import { useProviderReactions, toggleReaction } from '../hooks/useProviderReactions'

// موعد التذكير بالطلب المعلّق: أول دورة تذكير يومية (الساعة 9 صباحاً) بعد مرور 24 ساعة على الطلب.
// يُخزّن "اليوم التالي للتذكير" لأن مهمة الخادم اليومية تُرسل للطلبات التي يقع تاريخها غداً —
// فيصل التذكير مرة واحدة فقط، ويُمحى هذا الحقل تلقائياً على الخادم فور تغيّر حالة الطلب.
const REMINDER_HOUR = 9
function reminderDeadline(now = new Date()) {
  const due = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const day = new Date(due.getFullYear(), due.getMonth(), due.getDate(), REMINDER_HOUR, 0, 0)
  if (day < due) day.setDate(day.getDate() + 1) // فاتت دورة ذلك اليوم → اليوم التالي
  day.setDate(day.getDate() + 1)
  const p = (n) => String(n).padStart(2, '0')
  return `${day.getFullYear()}-${p(day.getMonth() + 1)}-${p(day.getDate())}`
}

export default function ProviderDetail() {
  const { providerId } = useParams()
  const navigate = useNavigate()
  const { user, profile, signIn, providerCard, isOwner } = useAuth()
  const toast = useToast()
  const { byId } = useServices()
  const { getRating, loading: ratingsLoading, error: ratingsError, retry: retryRatings } = useProviderRatings()
  const { showcase } = useShowcase(providerId)
  const { media } = useMedia(providerId)
  const { count: reactionCount, has: hasReaction } = useProviderReactions(providerId, user?.id)
  const formRef = useRef(null)

  const [provider, setProvider] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState(null)
  const [notifyResult, setNotifyResult] = useState(null)
  const [pushResult, setPushResult] = useState(null)
  const [coords, setCoords] = useState(null)
  const [locating, setLocating] = useState(false)
  // يمنع الضغط المزدوج على نفس زر المتابعة/الإعجاب أثناء الحفظ
  const reactBusy = useRef(new Set())

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const p = await db.getShared('providers', providerId)
        if (!active) return
        setProvider(p)
        if (!p) setNotFound(true)
      } catch {
        if (active) setNotFound(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [providerId])

  useEffect(() => {
    if (profile && !name) setName(profile.name || '')
    if (profile && !phone) setPhone(profile.phone || '')
  }, [profile, name, phone])

  if (loading) return <FullScreenLoader label="جارٍ تحميل مقدّم الخدمة…" />

  if (notFound || !provider) {
    return (
      <div className="h-full overflow-y-auto pb-24 md:pb-0">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <p className="text-gray-500">تعذّر العثور على مقدّم الخدمة هذا.</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    )
  }

  const service = byId(provider.serviceId)
  const Icon = service?.icon
  const isAvailable = provider.available !== false
  const rating = getRating(provider.id)
  // صاحب الصفحة يدير معرضه ومنشوراته، والمدير يستطيع حذف المحتوى المخالف فقط
  const canManage = !!providerCard && providerCard.id === provider.id
  const canModerate = canManage || !!isOwner
  const photoUrl = showcase?.photoUrl || null

  const worksCount = Array.isArray(media) ? media.length : 0
  const fansCount = reactionCount('fan', provider.id)
  const isFan = hasReaction('fan', provider.id)
  const avgRating = Number(rating?.avg) || 0
  const reviewsCount = Number(rating?.count) || 0
  // شارة التوثيق مبنية على بيانات حقيقية في ملف مقدّم الخدمة: هاتف + بريد إشعارات + حساب مرتبط
  const isVerified = !!(provider.phone && provider.notifyEmail && provider.providerUserId)
  // شارة التميّز تُمنح بعد ثلاثة تقييمات بمتوسط 4.5 أو أعلى
  const isFeatured = reviewsCount >= 3 && avgRating >= 4.5

  // تفاعل العملاء (إعجاب/متابعة) — يتطلّب تسجيل الدخول
  async function handleReact({ kind, targetId, active }) {
    if (!user?.id) {
      toast.info('سجّل الدخول للتفاعل مع مقدّم الخدمة')
      signIn()
      return
    }
    const key = `${kind}-${targetId}`
    if (reactBusy.current.has(key)) return
    reactBusy.current.add(key)
    try {
      await toggleReaction({ providerId: provider.id, kind, targetId, userId: user.id, active })
    } catch (err) {
      console.error('[خدمتي] تحديث التفاعل فشل', err?.code || err)
      toast.error(err?.say || 'تعذّر تحديث التفاعل، حاول مرة أخرى')
    } finally {
      reactBusy.current.delete(key)
    }
  }

  async function savePhoto(url, errMsg) {
    if (errMsg) {
      toast.error(errMsg)
      return
    }
    try {
      await saveShowcasePhoto(provider, url)
      toast.success(url ? 'تم تحديث صورتك العامة' : 'تمت إزالة الصورة')
    } catch (err) {
      console.error('[خدمتي] حفظ صورة مقدّم الخدمة فشل', err?.code || err)
      toast.error('تعذّر حفظ الصورة، حاول مرة أخرى')
    }
  }

  function scrollToForm() {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // جلب موقع العميل الحالي (GPS) وتعبئة العنوان — يفشل بأمان دون كسر النموذج
  async function locateMe() {
    setLocating(true)
    try {
      const pos = await maps.getCurrentLocation()
      const lat = Number(pos?.lat)
      const lng = Number(pos?.lng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error('no-coords')
      }
      setCoords({ lat, lng })

      // نحاول تحويل الإحداثيات إلى عنوان مقروء، وإن فشل نضع الإحداثيات نفسها
      let address = ''
      try {
        const place = await maps.reverseGeocode(lat, lng)
        address = (place?.address || '').trim()
      } catch {}
      setLocation(address || coordsText(lat, lng))
      setErrors((e) => ({ ...e, location: undefined }))
      toast.success('تم تحديد موقعك الحالي')
    } catch (err) {
      console.error('[خدمتي] تعذّر تحديد الموقع', err?.code || err?.message || err)
      toast.info(
        'تعذّر تحديد موقعك — تأكد من تفعيل خدمة الموقع (GPS) والسماح بالوصول للتطبيق، أو اكتب العنوان يدويًا. يمكنك إكمال الطلب نصيًا دون مشكلة.'
      )
    } finally {
      setLocating(false)
    }
  }

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'أدخل اسمك'
    const digits = (phone || '').replace(/\D/g, '')
    if (!phone.trim()) e.phone = 'أدخل رقم هاتفك'
    else if (digits.length < 7 || digits.length > 15) e.phone = 'رقم الهاتف غير صالح'
    if (!description.trim()) e.description = 'صف المشكلة أو الخدمة المطلوبة'
    else if (description.trim().length < 5) e.description = 'أضف وصفاً أوضح (5 أحرف على الأقل)'
    if (!location.trim()) e.location = 'أدخل الموقع أو العنوان'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    // قد تنتهي الجلسة أثناء فتح الصفحة — نتحقق قبل أي قراءة للمعرّف
    const uid = user?.id
    if (!uid) {
      toast.info('انتهت الجلسة — سجّل الدخول لإرسال الطلب')
      signIn()
      return
    }
    if (!validate()) return

    setSubmitting(true)
    try {
      // حفظ الاسم والهاتف في الملف الشخصي لملء النماذج مستقبلاً
      try {
        await db.update('profile', 'me', { name: name.trim(), phone: phone.trim() })
      } catch {}

      const order = {
        customerId: uid,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        providerId: provider.id,
        providerUserId: provider.providerUserId,
        providerName: provider.name,
        providerPhone: provider.phone,
        serviceId: provider.serviceId,
        serviceName: provider.serviceName || service?.name,
        // منطقة الطلب (حقل جديد على الطلبات الجديدة فقط) — للفلترة في لوحة الإدارة
        regionId: regionOf(provider),
        description: description.trim(),
        location: location.trim(),
        // إحداثيات الموقع عند تحديده تلقائياً — حقول جديدة على الطلبات الجديدة فقط
        latitude: coords ? coords.lat : null,
        longitude: coords ? coords.lng : null,
        locationUrl: coords
          ? googleMapsUrl({ latitude: coords.lat, longitude: coords.lng })
          : null,
        status: 'pending',
        // تذكير مقدّم الخدمة إن بقي الطلب معلّقاً أكثر من 24 ساعة (حقلان جديدان على الطلبات الجديدة فقط)
        providerEmail: provider.notifyEmail || null,
        reminderDeadline: provider.notifyEmail ? reminderDeadline() : null,
      }

      const created = await db.insertShared('orders', order, undefined, {
        groupId: provider.groupId,
        visibleTo: 'creator-and-admin',
        writableBy: 'admins',
      })

      setPlaced(created)

      // إشعار مقدّم الخدمة بالبريد الإلكتروني — لا يُعطّل حفظ الطلب بأي حال
      const res = await notifyProviderByEmail(order, created?.id, provider.notifyEmail)
      setNotifyResult(res)

      // تنبيه فوري على جوال مقدّم الخدمة — لا يُعطّل حفظ الطلب بأي حال
      const pr = await notifyProviderPush(provider.providerUserId, order, created?.id)
      setPushResult(pr)

      toast.success('تم إرسال طلبك بنجاح')
    } catch (err) {
      console.error(err)
      toast.error('تعذّر إرسال الطلب، حاول مرة أخرى')
    } finally {
      setSubmitting(false)
    }
  }

  if (placed) {
    return (
      <div className="h-full overflow-y-auto pb-24 md:pb-0">
        <div className="max-w-md mx-auto px-4 py-12 text-center animate-pop">
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="font-display font-black text-2xl text-gray-900 mt-5">تم إرسال طلبك!</h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            أرسلنا طلبك إلى <span className="font-semibold text-gray-700">{provider.name}</span>.
            يمكنك متابعة حالته لحظياً من صفحة طلباتك.
          </p>

          {notifyResult?.status === 'sent' && (
            <p className="mt-3 text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3.5 py-2.5 leading-relaxed">
              أُرسل إشعار بالبريد الإلكتروني إلى مقدّم الخدمة بطلبك الجديد.
            </p>
          )}
          {pushResult?.status === 'sent' && (
            <p className="mt-2 text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3.5 py-2.5 leading-relaxed">
              وأُرسل تنبيه فوري إلى جوال مقدّم الخدمة.
            </p>
          )}
          {notifyResult && notifyResult.status !== 'sent' && pushResult?.status !== 'sent' && (
            <p className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {notifyResult.reason} طلبك محفوظ بشكل صحيح، ويمكنك التواصل مع مقدّم الخدمة هاتفياً.
            </p>
          )}
          <div className="mt-7 flex flex-col gap-2.5">
            <button
              onClick={() => navigate(`/orders/${placed.id}`)}
              className="rounded-xl bg-primary text-white px-5 py-3 font-semibold"
            >
              متابعة حالة الطلب
            </button>
            <button
              onClick={() => navigate('/orders')}
              className="rounded-xl bg-white text-gray-700 ring-1 ring-gray-200 px-5 py-3 font-semibold"
            >
              عرض كل طلباتي
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      <div className="max-w-3xl mx-auto w-full px-4 md:px-8 py-5 pb-12">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary font-medium"
        >
          <ChevronRight className="w-4 h-4" />
          الرجوع
        </button>

        {/* الملف الشخصي لمقدّم الخدمة */}
        <div className="mt-3 relative overflow-hidden rounded-[32px] bg-white ring-1 ring-gray-100 shadow-[0_18px_40px_-24px_rgba(6,95,70,.45)] animate-fade-up">
          {/* الغلاف */}
          <div
            className={`relative h-32 md:h-44 overflow-hidden bg-gradient-to-br ${service?.gradient || 'from-emerald-500 to-teal-600'} animate-cover`}
          >
            <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />
            <div className="absolute -bottom-16 -start-10 w-56 h-56 rounded-full bg-white/15 blur-3xl" />
            <div className="absolute -top-12 end-24 w-40 h-40 rounded-full bg-black/10 blur-2xl" />
            {Icon && (
              <Icon className="absolute bottom-1 end-5 w-24 h-24 md:w-32 md:h-32 text-white/15 -rotate-12" />
            )}
            {provider.startingPrice != null && (
              <span className="absolute bottom-4 start-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-gray-800 backdrop-blur tabular-nums">
                يبدأ من {provider.startingPrice} ر.س
              </span>
            )}
            <span
              className={`absolute top-4 start-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold backdrop-blur ${
                isAvailable ? 'bg-white/90 text-emerald-700' : 'bg-black/30 text-white'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-white/70'}`} />
              {isAvailable ? 'متاح الآن' : 'مشغول حالياً'}
            </span>
          </div>

          <div className="px-5 md:px-7 pb-6">
            <div className="-mt-14 md:-mt-16 flex items-end justify-between gap-3">
              {canManage ? (
                <ProfilePhotoPicker
                  name={provider.name}
                  src={photoUrl}
                  className="w-24 h-24 md:w-28 md:h-28 text-3xl"
                  onSave={savePhoto}
                  onRemove={() => savePhoto('')}
                />
              ) : (
                <div className="rounded-full p-1.5 bg-white shadow-[0_12px_30px_-12px_rgba(6,95,70,.55)] ring-1 ring-gray-100">
                  <Avatar name={provider.name} src={photoUrl} size="lg" className="w-24 h-24 md:w-28 md:h-28 text-3xl" />
                </div>
              )}
              {canManage && !photoUrl && profile?.avatarUrl && (
                <button
                  onClick={() => savePhoto(profile.avatarUrl)}
                  className="mb-1 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 text-primary px-3 py-2 text-xs font-bold hover:bg-primary hover:text-white transition"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  استخدم صورة حسابي
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h1 className="font-display font-black text-2xl md:text-3xl text-gray-900">
                {provider.name}
              </h1>
              {isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 px-2.5 py-1 text-[11px] font-bold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  مُتحقق منه
                </span>
              )}
              {isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-amber-400 to-yellow-300 text-amber-950 px-2.5 py-1 text-[11px] font-black shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                  مُميز
                </span>
              )}
              {!isAvailable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-600 px-2.5 py-1 text-[11px] font-bold">
                  مشغول حالياً
                </span>
              )}
            </div>
            {service && (
              <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-gray-50 ring-1 ring-gray-100 ps-1 pe-3 py-1 text-sm font-semibold text-gray-700">
                {Icon && (
                  <span
                    className={`w-7 h-7 rounded-full bg-gradient-to-br ${service.gradient} text-white flex items-center justify-center`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                )}
                {service.name}
              </div>
            )}

            {provider.description && (
              <p className="mt-4 text-sm text-gray-600 leading-relaxed">{provider.description}</p>
            )}

            {/* شريط إحصائيات سريع */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-amber-50/70 ring-1 ring-amber-100 px-2 py-3 text-center">
                <div className="flex items-center justify-center gap-1 font-display font-black text-lg text-gray-900 tabular-nums">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  {ratingsLoading && !rating ? '…' : reviewsCount > 0 ? avgRating.toFixed(1) : '—'}
                </div>
                {ratingsError && !rating ? (
                  <button onClick={retryRatings} className="text-[11px] font-bold text-red-500 underline mt-0.5">
                    تعذّر التحميل · إعادة
                  </button>
                ) : (
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {ratingsLoading && !rating ? 'جارٍ التحميل' : reviewsCount > 0 ? `${reviewsCount} تقييم` : 'لا تقييمات بعد'}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-emerald-50/70 ring-1 ring-emerald-100 px-2 py-3 text-center">
                <div className="flex items-center justify-center gap-1 font-display font-black text-lg text-primary tabular-nums">
                  <Images className="w-4 h-4" />
                  {worksCount}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">عمل في المعرض</p>
              </div>

              <button
                onClick={() => handleReact({ kind: 'fan', targetId: provider.id, active: isFan })}
                aria-pressed={isFan}
                className={`rounded-2xl px-2 py-3 text-center ring-1 transition active:scale-[.98] ${
                  isFan ? 'bg-rose-50 ring-rose-100' : 'bg-white ring-gray-100 hover:bg-rose-50/50'
                }`}
              >
                <div
                  className={`flex items-center justify-center gap-1 font-display font-black text-lg tabular-nums ${
                    isFan ? 'text-rose-600' : 'text-gray-900'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFan ? 'fill-rose-500 text-rose-500' : 'text-rose-400'}`} />
                  {fansCount}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">{isFan ? 'تتابعه' : 'متابع'}</p>
              </button>
            </div>

            {/* التواصل والطلب */}
            <div className="mt-4 flex gap-2">
              {provider.phone && (
                <a
                  href={`tel:${provider.phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-gray-200 px-4 py-3.5 text-sm font-bold text-gray-800 hover:bg-gray-50 active:scale-[.99] transition"
                >
                  <Phone className="w-4 h-4 text-sky-600" />
                  اتصال مباشر
                </a>
              )}
              {!canManage && (
                <button
                  onClick={scrollToForm}
                  className="flex-[1.6] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-500 text-white px-5 py-3.5 font-bold shadow-lg shadow-emerald-500/30 hover:brightness-110 active:scale-[.99] transition"
                >
                  <Send className="w-5 h-5" />
                  اطلب الخدمة الآن
                </button>
              )}
            </div>

            {canManage && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3 text-xs text-emerald-800 leading-relaxed">
                <Eye className="w-4 h-4 shrink-0 mt-0.5" />
                هذه صفحتك العامة كما يراها العملاء. غيّر صورتك من زر الكاميرا، وأضف أعمالك ومنشوراتك من الأقسام بالأسفل.
              </div>
            )}
          </div>
        </div>

        {/* معرض الأعمال · المنشورات · الخدمات · التقييمات */}
        <ProviderPortfolio
          provider={provider}
          service={service}
          rating={rating}
          ratingsLoading={ratingsLoading}
          ratingsError={ratingsError}
          onRetryRatings={retryRatings}
          photoUrl={photoUrl}
          canManage={canManage}
          canModerate={canModerate}
          reactions={{ count: reactionCount, has: hasReaction }}
          onReact={handleReact}
          onOrder={scrollToForm}
        />

        {/* Order form */}
        <div ref={formRef} className="mt-8 scroll-mt-4">
          <h2 className="font-display font-bold text-lg text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            أنشئ طلباً
          </h2>

          {!user ? (
            <div className="mt-3 rounded-2xl bg-white p-6 ring-1 ring-gray-100 text-center">
              <LogIn className="w-8 h-8 text-primary mx-auto" />
              <p className="mt-3 text-sm text-gray-600">
                سجّل الدخول لإنشاء طلب ومتابعة حالته.
              </p>
              <button
                onClick={signIn}
                className="mt-4 rounded-xl bg-primary text-white px-6 py-3 font-semibold"
              >
                تسجيل الدخول
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-3 rounded-3xl bg-white p-5 ring-1 ring-gray-100 shadow-sm space-y-4"
            >
              <Field
                label="الاسم"
                icon={User}
                error={errors.name}
                value={name}
                onChange={setName}
                placeholder="اسمك الكامل"
              />
              <Field
                label="رقم الهاتف"
                icon={Phone}
                error={errors.phone}
                value={phone}
                onChange={setPhone}
                placeholder="05xxxxxxxx"
                type="tel"
                ltr
              />
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  وصف المشكلة أو الخدمة المطلوبة
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="مثال: تسريب مياه تحت حوض المطبخ…"
                  className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:ring-2 transition resize-none ${
                    errors.description
                      ? 'border-red-300 focus:ring-red-200 bg-red-50/40'
                      : 'border-gray-200 focus:ring-primary/30 focus:border-primary'
                  }`}
                />
                {errors.description && (
                  <p className="text-xs text-red-500 mt-1">{errors.description}</p>
                )}
              </div>
              <Field
                label="الموقع / العنوان"
                icon={MapPin}
                error={errors.location}
                value={location}
                onChange={setLocation}
                placeholder="الحي، المدينة، أقرب معلم"
              />

              {/* تحديد الموقع الحالي عبر GPS */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={locateMe}
                  disabled={locating}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 text-primary ring-1 ring-primary/20 px-4 py-3 text-sm font-semibold hover:bg-emerald-100 active:scale-[.99] transition disabled:opacity-60"
                >
                  {locating ? (
                    <Spinner className="w-4 h-4" />
                  ) : (
                    <LocateFixed className="w-4 h-4" />
                  )}
                  {locating ? 'جارٍ تحديد موقعك…' : 'تحديد موقعي الحالي عبر الخريطة 📍'}
                </button>

                {coords && (
                  <div className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="flex-1">
                      تم تحديد موقعك الحالي وسيُرفق مع الطلب، ويفتحه مقدّم الخدمة مباشرة على
                      الخريطة. يمكنك تعديل العنوان نصيًا.
                    </span>
                    <button
                      type="button"
                      onClick={() => setCoords(null)}
                      className="shrink-0 p-1 rounded-lg hover:bg-emerald-100 text-emerald-700"
                      aria-label="إزالة الموقع المحدد"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 font-semibold hover:bg-emerald-700 transition disabled:opacity-50"
              >
                {submitting ? <Spinner className="w-5 h-5 border-white/40 border-t-white" /> : <Send className="w-5 h-5" />}
                {submitting ? 'جارٍ الإرسال…' : 'إرسال الطلب'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

// أسباب فشل الإشعار — تُعرض للمستخدم بدل تجاهل الخطأ بصمت
const EMAIL_REASONS = {
  BAD_RECIPIENT: 'بريد مقدّم الخدمة غير صالح، فلم يُرسل الإشعار التلقائي.',
  QUOTA_EXCEEDED: 'تم الوصول إلى الحد اليومي لرسائل البريد، فلم يُرسل الإشعار الآن.',
  DAILY_LIMIT: 'تم الوصول إلى الحد اليومي لرسائل البريد، فلم يُرسل الإشعار الآن.',
  RATE_LIMITED: 'أُرسلت رسائل كثيرة بسرعة، فلم يُرسل الإشعار الآن.',
  EMAIL_PROVIDER: 'تعذّر الإرسال من خدمة البريد، فلم يصل الإشعار التلقائي.',
  SEND_FAILED: 'تعذّر إرسال الإشعار التلقائي بالبريد الإلكتروني.',
  TIMEOUT: 'انتهت مهلة الإرسال، فلم يصل الإشعار التلقائي.',
  NETWORK: 'انقطع الاتصال أثناء الإرسال، فلم يصل الإشعار التلقائي.',
}

/**
 * إرسال إشعار بالبريد الإلكتروني لمقدّم الخدمة إلى بريده المسجّل في ملفه.
 * لا يُطلق استثناءً أبداً — فشل الإشعار لا يجب أن يُسقط حفظ الطلب.
 */
async function notifyProviderByEmail(order, orderId, providerEmail) {
  const to = (providerEmail || '').trim()
  if (!to) {
    return {
      status: 'not_configured',
      reason: 'لم يُسجّل مقدّم الخدمة بريد إشعارات في ملفه بعد، فلم يُرسل الإشعار التلقائي.',
    }
  }
  try {
    const appUrl = import.meta.env.VITE_APP_URL || window.location.origin
    await email.send({
      to,
      subject: `طلب جديد: ${order.serviceName || 'خدمة'} من ${order.customerName}`,
      body: [
        'وصل طلب جديد إلى خدمتي.',
        '',
        `الخدمة: ${order.serviceName || '—'}`,
        `العميل: ${order.customerName}`,
        `الهاتف: ${order.customerPhone}`,
        `الموقع: ${order.location}`,
        `الوصف: ${order.description}`,
        '',
        `لعرض الطلب ومتابعته: ${appUrl}/#/orders/${orderId}`,
      ].join('\n'),
      idempotencyKey: `order-${orderId}-provider-email`,
    })
    return { status: 'sent', code: null, reason: null }
  } catch (err) {
    const code = err?.code || 'SEND_FAILED'
    console.error('[خدمتي] فشل إشعار البريد لمقدّم الخدمة', code, err)
    return {
      status: 'failed',
      code,
      reason: EMAIL_REASONS[code] || 'تعذّر إرسال الإشعار التلقائي بالبريد الإلكتروني.',
    }
  }
}

// أسباب فشل الإشعار الفوري — تُعرض للمستخدم بدل تجاهل الخطأ بصمت
const PUSH_REASONS = {
  not_subscribed: 'لم يفعّل مقدّم الخدمة الإشعارات على جواله بعد، فلم يصل تنبيه فوري.',
  unsupported: 'جهاز مقدّم الخدمة لا يدعم الإشعارات الفورية، فلم يصل تنبيه.',
  error: 'تعذّر إرسال الإشعار الفوري هذه المرة.',
}

/**
 * إرسال تنبيه فوري (إشعار جوال) إلى حساب مقدّم الخدمة.
 * لا يُطلق استثناءً أبداً — فشل الإشعار لا يجب أن يُسقط حفظ الطلب.
 */
async function notifyProviderPush(providerUserId, order, orderId) {
  const uid = (providerUserId || '').trim()
  if (!uid) {
    return {
      status: 'not_configured',
      code: null,
      reason: 'لم يُربط حساب مقدّم الخدمة بعد، فلم يُرسل تنبيه فوري.',
    }
  }
  try {
    const res = await push.send(uid, {
      title: `طلب جديد: ${order.serviceName || 'خدمة'}`,
      body: `${order.customerName} — ${order.location || 'بدون موقع'}`,
      url: `#/orders/${orderId}`,
    })
    if (res && Number(res.sent) > 0) return { status: 'sent', code: null, reason: null }
    return { status: 'failed', code: 'not_subscribed', reason: PUSH_REASONS.not_subscribed }
  } catch (err) {
    const code = err?.code || 'error'
    console.error('[خدمتي] فشل الإشعار الفوري لمقدّم الخدمة', code, err)
    return { status: 'failed', code, reason: PUSH_REASONS[code] || PUSH_REASONS.error }
  }
}

function Field({ label, icon: Icon, error, value, onChange, placeholder, type = 'text', ltr }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          dir={ltr ? 'ltr' : undefined}
          className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:ring-2 transition ${
            Icon ? 'ps-10' : ''
          } ${
            ltr ? 'text-left' : ''
          } ${
            error
              ? 'border-red-300 focus:ring-red-200 bg-red-50/40'
              : 'border-gray-200 focus:ring-primary/30 focus:border-primary'
          }`}
        />
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
