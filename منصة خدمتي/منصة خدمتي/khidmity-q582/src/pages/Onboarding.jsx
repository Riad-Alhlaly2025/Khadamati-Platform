import { useMemo, useState } from 'react'
import { UserRound, Wrench, Phone, User, Sparkles, MapPin, Check, Search } from 'lucide-react'
import { useRegionProviderCounts } from '../hooks/useRegionProviderCounts'
import { db } from '../lib/db'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { Spinner } from '../components/Spinner'
import { useRegions } from '../hooks/useRegions'

export default function Onboarding() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const { activeRegions, setSelected: setActiveRegion } = useRegions()

  const [role, setRole] = useState(null)
  const [name, setName] = useState(user?.displayName || '')
  const [phone, setPhone] = useState('')
  // المنطقة إجبارية — تبدأ فارغة حتى يختارها المستخدم بنفسه
  const [regionId, setRegionId] = useState('')
  const [regionQuery, setRegionQuery] = useState('')
  const { countFor } = useRegionProviderCounts()

  const visibleRegions = useMemo(() => {
    const q = regionQuery.trim()
    if (!q) return activeRegions
    return activeRegions.filter((r) => String(r.name).includes(q))
  }, [activeRegions, regionQuery])

  function pickRegion(id) {
    setRegionId(id)
    setErrors((x) => (x.region ? { ...x, region: undefined } : x))
  }
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function validate() {
    const e = {}
    if (!role) e.role = 'اختر نوع حسابك'
    if (!name.trim()) e.name = 'أدخل اسمك'
    const digits = (phone || '').replace(/\D/g, '')
    if (!phone.trim()) e.phone = 'أدخل رقم هاتفك'
    else if (digits.length < 7 || digits.length > 15) e.phone = 'رقم الهاتف غير صالح'
    if (!regionId || !activeRegions.some((r) => r.id === regionId)) e.region = 'اختر منطقتك / محافظتك'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(ev) {
    ev.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      await db.upsert(
        'profile',
        { role, name: name.trim(), phone: phone.trim(), regionId },
        'me',
      )
      // اعتمد المنطقة المختارة فوراً لعرض مقدّمي الخدمة فيها
      setActiveRegion(regionId)
      toast.success(role === 'provider' ? 'أهلاً بك! لنكمل إنشاء ملفك' : 'تم إنشاء حسابك بنجاح')
      refresh()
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
        className="min-h-full flex items-center justify-center px-4"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="w-full max-w-md py-8">
          <div className="text-center animate-fade-up">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Sparkles className="w-7 h-7" />
            </div>
            <h1 className="font-display font-black text-2xl text-gray-900 mt-4">مرحباً بك في خدمتي</h1>
            <p className="text-sm text-gray-500 mt-1.5">
              لنبدأ — اختر نوع حسابك لإعداد تجربتك.
            </p>
          </div>

          <form onSubmit={submit} noValidate className="mt-7 space-y-5">
            {/* Role selection */}
            <div>
              <div className="grid grid-cols-2 gap-3">
                <RoleCard
                  active={role === 'customer'}
                  onClick={() => setRole('customer')}
                  icon={UserRound}
                  title="عميل"
                  subtitle="أبحث عن خدمة"
                />
                <RoleCard
                  active={role === 'provider'}
                  onClick={() => setRole('provider')}
                  icon={Wrench}
                  title="مقدّم خدمة"
                  subtitle="أقدّم خدمة"
                />
              </div>
              {errors.role && <p className="text-xs text-red-500 mt-1.5">{errors.role}</p>}
            </div>

            <Field
              label="الاسم"
              icon={User}
              value={name}
              onChange={setName}
              placeholder="اسمك الكامل"
              error={errors.name}
            />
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

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                المنطقة / المحافظة <span className="text-red-500">*</span>
              </label>
              <div
                role="radiogroup"
                aria-label="المنطقة / المحافظة"
                className={`rounded-2xl p-2 ring-1 transition ${
                  errors.region ? 'ring-red-300 bg-red-50/40' : 'ring-gray-200 bg-gray-50/60'
                }`}
              >
                {activeRegions.length > 5 && (
                  <div className="relative mb-2">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <input
                      type="text"
                      value={regionQuery}
                      onChange={(e) => setRegionQuery(e.target.value)}
                      placeholder="ابحث عن منطقتك…"
                      className="w-full rounded-xl bg-white border border-gray-200 ps-9 pe-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto">
                  {visibleRegions.map((r) => {
                    const active = r.id === regionId
                    const [city, ...rest] = String(r.name).split(/\s*[-–]\s*/)
                    const gov = rest.join(' - ')
                    const n = countFor(r.id)
                    return (
                      <button
                        key={r.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickRegion(r.id)}
                        className={`relative flex items-center gap-3 rounded-xl px-3 py-3 text-start transition active:scale-[.98] ${
                          active
                            ? 'bg-primary text-white shadow-md shadow-emerald-500/25'
                            : 'bg-white ring-1 ring-gray-100 hover:ring-primary/40'
                        }`}
                      >
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-primary'
                          }`}
                        >
                          <MapPin className="w-5 h-5" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-display font-bold text-sm truncate">{city}</span>
                          <span className={`block text-[11px] truncate ${active ? 'text-emerald-50' : 'text-gray-400'}`}>
                            {gov ? `محافظة ${gov} • ` : ''}
                            {n > 0 ? `${n} مقدّم خدمة متاح` : 'لا مقدّمي خدمة بعد'}
                          </span>
                        </span>
                        {active && <Check className="w-5 h-5 shrink-0" />}
                      </button>
                    )
                  })}
                  {visibleRegions.length === 0 && (
                    <p className="col-span-full text-center text-xs text-gray-400 py-4">
                      لا توجد منطقة بهذا الاسم
                    </p>
                  )}
                </div>
              </div>
              {errors.region ? (
                <p className="text-xs text-red-500 mt-1">{errors.region}</p>
              ) : (
                <p className="text-xs text-gray-400 mt-1">
                  {role === 'provider'
                    ? 'المنطقة التي تقدّم فيها خدماتك — تظهر بطاقتك لعملائها.'
                    : 'نعرض لك مقدّمي الخدمة في منطقتك، ويمكنك تغييرها لاحقاً من الرئيسية.'}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 font-semibold hover:bg-emerald-700 transition disabled:opacity-50"
            >
              {submitting ? <Spinner className="w-5 h-5 border-white/40 border-t-white" /> : null}
              {submitting ? 'جارٍ الحفظ…' : 'متابعة'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function RoleCard({ active, onClick, icon: Icon, title, subtitle }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl p-5 text-center ring-1 transition-all active:scale-[.98] ${
        active
          ? 'bg-primary text-white ring-primary shadow-lg shadow-emerald-500/25'
          : 'bg-white text-gray-700 ring-gray-200 hover:ring-primary/40'
      }`}
    >
      <Icon className={`w-7 h-7 mx-auto ${active ? 'text-white' : 'text-primary'}`} />
      <p className="font-display font-bold mt-2.5">{title}</p>
      <p className={`text-xs mt-0.5 ${active ? 'text-emerald-50' : 'text-gray-400'}`}>{subtitle}</p>
    </button>
  )
}

function Field({ label, icon: Icon, value, onChange, placeholder, type = 'text', ltr, error }) {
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
          } ${ltr ? 'text-left' : ''} ${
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
