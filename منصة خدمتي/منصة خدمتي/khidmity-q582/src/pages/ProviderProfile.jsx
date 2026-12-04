import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wrench, User, Phone, FileText, Banknote, Sparkles, Mail, Star, MapPin } from 'lucide-react'
import { useRegions } from '../hooks/useRegions'
import { regionOf } from '../data/regions'
import { db } from '../lib/db'
import { social } from '../lib/social'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { Spinner } from '../components/Spinner'
import { useServices } from '../hooks/useServices'
import { Stars } from '../components/RatingStars'
import { useProviderRatings } from '../hooks/useProviderRatings'

export default function ProviderProfile() {
  const navigate = useNavigate()
  const { user, profile, providerCard, refresh } = useAuth()
  const toast = useToast()
  const { activeServices, byId } = useServices()
  const { getRating } = useProviderRatings()
  const { activeRegions, byId: regionById, selectedId: chosenRegion } = useRegions()

  const editing = !!providerCard
  // متوسط تقييمات العملاء على هذا الملف
  const myRating = editing ? getRating(providerCard.id) : null
  // أبقِ الخدمة الحالية ظاهرة حتى لو أوقفها المدير
  const current = providerCard?.serviceId ? byId(providerCard.serviceId) : null
  const pickerServices =
    current && !activeServices.some((s) => s.id === current.id)
      ? [...activeServices, current]
      : activeServices

  const [name, setName] = useState(providerCard?.name || profile?.name || '')
  const [serviceId, setServiceId] = useState(providerCard?.serviceId || '')
  const [description, setDescription] = useState(providerCard?.description || '')
  const [phone, setPhone] = useState(providerCard?.phone || profile?.phone || '')
  // بريد استلام إشعارات الطلبات — يُقترح بريد الحساب تلقائياً ويمكن تغييره
  const [notifyEmail, setNotifyEmail] = useState(providerCard?.notifyEmail || user?.email || '')
  const [startingPrice, setStartingPrice] = useState(
    providerCard?.startingPrice != null ? String(providerCard.startingPrice) : '',
  )
  const [available, setAvailable] = useState(providerCard?.available !== false)
  // المنطقة: البطاقات القديمة بدون منطقة تُعرض على «عتق - شبوة» تلقائياً
  const [regionId, setRegionId] = useState(
    providerCard ? regionOf(providerCard) : chosenRegion,
  )
  // أبقِ المنطقة الحالية ظاهرة حتى لو أوقفها المدير
  const currentRegion = regionById(regionId)
  const regionOptions =
    currentRegion && !activeRegions.some((r) => r.id === currentRegion.id)
      ? [...activeRegions, currentRegion]
      : activeRegions
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'أدخل اسمك أو اسم النشاط'
    if (!serviceId) e.serviceId = 'اختر نوع الخدمة'
    else if (!byId(serviceId)) e.serviceId = 'الخدمة المختارة لم تعد متاحة، اختر خدمة أخرى'
    if (!description.trim()) e.description = 'أضف وصفاً لخدماتك'
    const digits = (phone || '').replace(/\D/g, '')
    if (!phone.trim()) e.phone = 'أدخل رقم هاتفك'
    else if (digits.length < 7 || digits.length > 15) e.phone = 'رقم الهاتف غير صالح'
    if (startingPrice === '' || isNaN(Number(startingPrice)) || Number(startingPrice) < 0) {
      e.price = 'أدخل سعراً ابتدائياً صحيحاً'
    }
    const mail = (notifyEmail || '').trim()
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
      e.notifyEmail = 'أدخل بريداً إلكترونياً صحيحاً'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(ev) {
    ev.preventDefault()
    // الجلسة قد تنتهي أثناء فتح الشاشة — نتحقق قبل استخدام المعرّف
    const uid = user?.id
    if (!uid) {
      toast.error('انتهت الجلسة — سجّل الدخول من جديد')
      return
    }
    if (!validate()) return
    setSubmitting(true)
    try {
      // الخدمة قد يكون حذفها المدير أثناء فتح الشاشة — لا ننهار في هذه الحالة
      const service = byId(serviceId)
      const data = {
        name: name.trim(),
        serviceId,
        serviceName: service?.name || providerCard?.serviceName || 'خدمة',
        description: description.trim(),
        phone: phone.trim(),
        notifyEmail: (notifyEmail || '').trim().toLowerCase(),
        startingPrice: Number(startingPrice),
        available,
        regionId: regionId || regionOf(providerCard),
      }

      if (editing) {
        await db.updateShared('providers', providerCard.id, data)
        toast.success('تم تحديث ملفك بنجاح')
      } else {
        // إنشاء مجموعة خاصة بهذا المقدّم ليقرأ طلباته ويحدّثها فقط
        const g = await social.getOrCreateGroup({
          name: `مقدم خدمة: ${name.trim()}`,
          key: 'provider-' + uid,
        })
        await social.joinGroup(g.id)
        await db.insertShared('providers', { ...data, providerUserId: uid, groupId: g.id })
        toast.success('تم إنشاء ملفك كمقدّم خدمة')
      }

      // تحديث الاسم والهاتف في الملف الشخصي
      try {
        await db.update('profile', 'me', { name: name.trim(), phone: phone.trim() })
      } catch {}

      refresh()
      navigate('/orders')
    } catch (err) {
      console.error(err)
      toast.error('تعذّر حفظ البيانات، حاول مرة أخرى')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <div
        className="min-h-full flex items-start justify-center px-4"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="w-full max-w-md py-8">
          <div className="text-center animate-fade-up">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Wrench className="w-7 h-7" />
            </div>
            <h1 className="font-display font-black text-2xl text-gray-900 mt-4">
              {editing ? 'تعديل ملفك' : 'أنشئ ملفك كمقدّم خدمة'}
            </h1>
            <p className="text-sm text-gray-500 mt-1.5">
              {editing
                ? 'حدّث معلوماتك ليتمكن العملاء من إيجادك.'
                : 'ستظهر بطاقتك للعملاء عند اختيارهم خدمتك.'}
            </p>
          </div>

          {/* متوسط تقييم عملائك — يظهر فقط عند وجود تقييمات */}
          {editing && myRating?.count > 0 && (
            <div className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-gray-100 flex items-center gap-4 animate-fade-up">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-700">تقييم عملائك</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <Stars value={myRating.avg} size="sm" />
                  <span className="font-display font-bold text-gray-800">
                    {Number(myRating.avg || 0).toFixed(1)}
                  </span>
                  <span className="text-xs text-gray-400">({myRating.count} تقييم)</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Star className="w-6 h-6 fill-amber-400" />
              </div>
            </div>
          )}

          <form onSubmit={submit} noValidate className="mt-7 space-y-4">
            <Field
              label="الاسم / اسم النشاط"
              icon={User}
              value={name}
              onChange={setName}
              placeholder="مثال: ورشة أحمد للكهرباء"
              error={errors.name}
            />

            {/* Service picker */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                نوع الخدمة
              </label>
              <div className="grid grid-cols-3 gap-2">
                {pickerServices.map((s) => {
                  const Icon = s.icon
                  const active = serviceId === s.id
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setServiceId(s.id)}
                      className={`rounded-xl p-3 text-center ring-1 transition-all active:scale-[.97] ${
                        active
                          ? 'bg-primary text-white ring-primary shadow-md shadow-emerald-500/25'
                          : 'bg-white text-gray-600 ring-gray-200 hover:ring-primary/40'
                      }`}
                    >
                      <Icon className={`w-5 h-5 mx-auto ${active ? 'text-white' : 'text-primary'}`} />
                      <span className="block text-xs font-semibold mt-1.5">{s.name}</span>
                    </button>
                  )
                })}
              </div>
              {errors.serviceId && (
                <p className="text-xs text-red-500 mt-1.5">{errors.serviceId}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                وصف خدماتك
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="مثال: صيانة كهربائية منزلية شاملة، تركيب مفاتيح وإضاءة…"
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
              label="رقم الهاتف"
              icon={Phone}
              value={phone}
              onChange={setPhone}
              placeholder="05xxxxxxxx"
              type="tel"
              ltr
              error={errors.phone}
            />
            <Field
              label="بريد استلام إشعارات الطلبات"
              icon={Mail}
              value={notifyEmail}
              onChange={setNotifyEmail}
              placeholder="you@example.com"
              type="email"
              ltr
              error={errors.notifyEmail}
              hint="يُرسل إليه إشعار فوري عند وصول طلب جديد. يُخزَّن مع بطاقتك العامة كرقم هاتفك، فاستخدم بريداً ترغب بنشره."
            />
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                المنطقة / المحافظة
              </label>
              <div className="relative">
                <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                <select
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white ps-10 pe-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                >
                  {regionOptions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                تظهر بطاقتك للعملاء الذين اختاروا هذه المنطقة.
              </p>
            </div>

            <Field
              label="السعر الابتدائي (ر.س)"
              icon={Banknote}
              value={startingPrice}
              onChange={setStartingPrice}
              placeholder="مثال: 150"
              type="number"
              ltr
              error={errors.price}
            />

            {/* Availability toggle */}
            <button
              type="button"
              onClick={() => setAvailable((v) => !v)}
              className="w-full flex items-center justify-between rounded-xl bg-white ring-1 ring-gray-200 px-4 py-3.5"
            >
              <span className="text-sm font-semibold text-gray-700">متاح لاستقبال الطلبات الآن</span>
              <span
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition ${
                  available ? 'bg-primary' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                    available ? 'start-[22px]' : 'start-0.5'
                  }`}
                />
              </span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 font-semibold hover:bg-emerald-700 transition disabled:opacity-50"
            >
              {submitting ? <Spinner className="w-5 h-5 border-white/40 border-t-white" /> : null}
              {submitting ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إنشاء الملف'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function Field({ label, icon: Icon, value, onChange, placeholder, type = 'text', ltr, error, hint }) {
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
          inputMode={type === 'number' ? 'numeric' : undefined}
          className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:ring-2 transition ${
            Icon ? 'ps-10' : ''
          } ${ltr ? 'text-left' : ''} ${
            error
              ? 'border-red-300 focus:ring-red-200 bg-red-50/40'
              : 'border-gray-200 focus:ring-primary/30 focus:border-primary'
          }`}
        />
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      {!error && hint && <p className="text-xs text-gray-400 mt-1 leading-relaxed">{hint}</p>}
    </div>
  )
}
