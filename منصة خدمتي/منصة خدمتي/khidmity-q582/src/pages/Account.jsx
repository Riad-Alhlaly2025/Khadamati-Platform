import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LogOut,
  LogIn,
  User,
  Phone,
  Wrench,
  Pencil,
  CheckCircle2,
  Mail,
  UserRound,
  ShieldCheck,
  ChevronLeft,
  MapPin,
  Sparkles,
  BadgeCheck,
  IdCard,
  Briefcase,
  ClipboardList,
  MessageCircle,
  BellRing,
  Settings,
  Images,
} from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useRegions } from '../hooks/useRegions'
import { Spinner } from '../components/Spinner'
import NotificationCard from '../components/NotificationCard'
import PortfolioIntro from '../components/PortfolioIntro'
import SettingsSheet from '../components/SettingsSheet'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import { useServices } from '../hooks/useServices'

function SettingsButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label="الإعدادات"
      className="group absolute top-3 md:top-5 end-3 md:end-6 z-10 w-11 h-11 rounded-2xl bg-white/15 backdrop-blur ring-1 ring-white/30 text-white flex items-center justify-center shadow-lg shadow-emerald-900/20 hover:bg-white hover:text-emerald-700 active:scale-95 transition"
    >
      <Settings className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
    </button>
  )
}

function SectionTitle({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <span className="w-10 h-10 shrink-0 rounded-2xl bg-emerald-50 text-primary ring-1 ring-emerald-100 flex items-center justify-center">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display font-black text-[15px] md:text-base text-gray-900 leading-tight">{title}</h2>
          {hint && <p className="text-xs text-gray-400 mt-1 leading-relaxed">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

const cardCls =
  'rounded-[28px] bg-white p-5 md:p-6 ring-1 ring-gray-100 shadow-[0_1px_2px_rgba(15,23,42,.04),0_12px_32px_-16px_rgba(15,23,42,.12)]'

export default function Account() {
  const navigate = useNavigate()
  const { user, profile, providerCard, signIn, signOut, refresh, isOwner } = useAuth()
  const toast = useToast()
  const { byId } = useServices()
  const { selected } = useRegions()

  const isProvider = profile?.role === 'provider'

  const [name, setName] = useState(profile?.name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [saving, setSaving] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  async function saveProfile(ev) {
    ev.preventDefault()
    setSaving(true)
    try {
      await db.update('profile', 'me', { name: name.trim(), phone: phone.trim() })
      toast.success('تم حفظ بياناتك')
      refresh()
    } catch (err) {
      console.error(err)
      toast.error('تعذّر الحفظ')
    } finally {
      setSaving(false)
    }
  }

  async function savePhoto(url, errorMsg) {
    if (!url) {
      if (errorMsg) toast.error(errorMsg)
      return
    }
    try {
      await db.update('profile', 'me', { avatarUrl: url })
      toast.success('تم تحديث صورتك الشخصية')
      refresh()
    } catch (err) {
      console.error(err)
      toast.error('تعذّر حفظ الصورة')
    }
  }

  async function removePhoto() {
    try {
      await db.update('profile', 'me', { avatarUrl: '' })
      toast.info('تمت إزالة الصورة')
      refresh()
    } catch (err) {
      console.error(err)
      toast.error('تعذّرت إزالة الصورة')
    }
  }

  async function becomeProvider() {
    setSwitching(true)
    try {
      await db.update('profile', 'me', { role: 'provider' })
      toast.info('لنكمل — أنشئ ملفك كمقدّم خدمة')
      refresh()
    } catch (err) {
      console.error(err)
      toast.error('تعذّر التبديل')
    } finally {
      setSwitching(false)
    }
  }

  /* ───────── زائر غير مسجّل ───────── */
  if (!user) {
    return (
      <div className="h-full overflow-y-auto pb-24 md:pb-0">
        <div className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-600 via-teal-600 to-transparent opacity-95" />
          <div className="absolute -top-20 -start-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute top-10 -end-10 w-48 h-48 rounded-full bg-amber-300/20 blur-2xl" />

          <SettingsButton onClick={() => setSettingsOpen(true)} />
          <div className="relative max-w-md mx-auto px-5 pt-14 pb-10 text-center">
            <div className="animate-pop w-24 h-24 mx-auto rounded-[30px] bg-white/15 backdrop-blur ring-1 ring-white/30 text-white flex items-center justify-center shadow-2xl shadow-emerald-900/30">
              <UserRound className="w-11 h-11" />
            </div>
            <h1 className="animate-fade-up font-display font-black text-3xl text-white mt-6">حسابك في خدمتي</h1>
            <p className="animate-fade-up text-sm text-emerald-50/90 mt-2 leading-relaxed [animation-delay:80ms]">
              سجّل الدخول لإنشاء الطلبات ومتابعتها، أو أنشئ حساباً كمقدّم خدمة لاستقبال الطلبات.
            </p>

            <div className={`${cardCls} mt-8 text-start animate-fade-up [animation-delay:160ms]`}>
              <ul className="space-y-3.5">
                {[
                  { icon: ClipboardList, t: 'اطلب أي خدمة منزلية بخطوات بسيطة' },
                  { icon: MessageCircle, t: 'تواصل مباشرة مع مقدّم الخدمة' },
                  { icon: BellRing, t: 'تابع حالة طلبك لحظة بلحظة' },
                ].map(({ icon: I, t }) => (
                  <li key={t} className="flex items-center gap-3">
                    <span className="w-9 h-9 shrink-0 rounded-xl bg-emerald-50 text-primary flex items-center justify-center">
                      <I className="w-[18px] h-[18px]" />
                    </span>
                    <span className="text-sm font-medium text-gray-700">{t}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={signIn}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-white px-6 py-3.5 font-display font-bold shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 hover:shadow-xl active:scale-[.98] transition"
              >
                <LogIn className="w-5 h-5" />
                تسجيل الدخول / إنشاء حساب
              </button>
            </div>
          </div>
        </div>
        <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </div>
    )
  }

  const service = isProvider ? byId(providerCard?.serviceId) : null
  const SIcon = service?.icon
  const displayName = profile?.name || user.displayName || 'مستخدم'

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      {/* ───────── رأس الصفحة ───────── */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500" />
        <div className="absolute -top-24 -end-20 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-24 -start-10 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '18px 18px',
          }}
        />

        <SettingsButton onClick={() => setSettingsOpen(true)} />
        <div className="relative max-w-5xl mx-auto w-full px-4 md:px-8 pt-14 md:pt-10 pb-20 md:pb-24">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5 text-center sm:text-start">
            <div className="animate-pop relative">
              <ProfilePhotoPicker
                name={profile?.name || user.displayName || user.email}
                src={profile?.avatarUrl || null}
                onSave={savePhoto}
                onRemove={removePhoto}
                className="w-20 h-20 md:w-24 md:h-24 text-2xl md:text-3xl ring-4 ring-emerald-700/30"
              />
              <span className="absolute -bottom-1 -end-1 w-8 h-8 rounded-full bg-white text-primary flex items-center justify-center shadow-lg ring-2 ring-emerald-600">
                {isProvider ? <Wrench className="w-4 h-4" /> : <BadgeCheck className="w-4 h-4" />}
              </span>
            </div>

            <div className="flex-1 min-w-0 animate-fade-up">
              <p className="text-emerald-100/80 text-xs font-semibold tracking-wide">أهلاً بك 👋</p>
              <h1 className="font-display font-black text-2xl md:text-3xl text-white truncate mt-0.5">{displayName}</h1>
              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-emerald-700 px-3 py-1.5 text-xs font-bold shadow-sm">
                  {isProvider ? <Briefcase className="w-3.5 h-3.5" /> : <UserRound className="w-3.5 h-3.5" />}
                  {isProvider ? 'مقدّم خدمة' : 'عميل'}
                </span>
                {selected?.name && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur ring-1 ring-white/25 text-white px-3 py-1.5 text-xs font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    {selected.name}
                  </span>
                )}
                {isOwner && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-amber-950 px-3 py-1.5 text-xs font-bold shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    مدير
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center sm:justify-start gap-1.5 text-sm text-emerald-50/85 animate-fade-up [animation-delay:80ms]">
            <Mail className="w-4 h-4 shrink-0" />
            <span className="truncate" dir="ltr">{user.email}</span>
          </div>
        </div>
      </div>

      {/* ───────── المحتوى ───────── */}
      <div className="relative -mt-12 md:-mt-14 max-w-5xl mx-auto w-full px-4 md:px-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-5">
          {/* العمود الرئيسي */}
          <div className="lg:col-span-3 space-y-4 md:space-y-5">
            {/* بياناتي */}
            <form onSubmit={saveProfile} className={`${cardCls} animate-fade-up [animation-delay:120ms]`}>
              <SectionTitle icon={IdCard} title="بياناتي" hint="الاسم ورقم الهاتف الظاهران لمقدّمي الخدمة والعملاء" />

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">الاسم</label>
                  <div className="relative group">
                    <User className="absolute start-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-400 group-focus-within:text-primary transition" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-2xl bg-gray-50/80 border border-gray-200/80 px-4 ps-11 py-3.5 text-[15px] font-medium text-gray-900 outline-none focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary transition"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">رقم الهاتف</label>
                  <div className="relative group">
                    <Phone className="absolute start-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-400 group-focus-within:text-primary transition" />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      dir="ltr"
                      className="w-full rounded-2xl bg-gray-50/80 border border-gray-200/80 px-4 ps-11 py-3.5 text-[15px] font-medium text-gray-900 text-left outline-none focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary transition"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-dashed border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary text-white px-6 py-3 font-display font-bold shadow-md shadow-emerald-600/25 hover:bg-emerald-700 hover:shadow-lg active:scale-[.98] transition disabled:opacity-50"
                >
                  {saving ? <Spinner className="w-4 h-4 border-white/40 border-t-white" /> : <CheckCircle2 className="w-5 h-5" />}
                  حفظ التغييرات
                </button>
              </div>
            </form>

            {/* إشعارات الجوال */}
            <div className="animate-fade-up [animation-delay:180ms]">
              <NotificationCard />
            </div>
          </div>

          {/* العمود الجانبي */}
          <div className="lg:col-span-2 space-y-4 md:space-y-5">
            {/* ملف مقدّم الخدمة */}
            {isProvider ? (
              providerCard ? (
                <div className={`${cardCls} animate-fade-up [animation-delay:160ms]`}>
                  <SectionTitle
                    icon={Wrench}
                    title="ملفي كمقدّم خدمة"
                    action={
                      <button
                        onClick={() => navigate('/provider-profile')}
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 text-primary px-3 py-2 text-xs font-bold hover:bg-primary hover:text-white transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        تعديل
                      </button>
                    }
                  />
                  <div className="mt-5 relative overflow-hidden rounded-3xl bg-gradient-to-br from-gray-50 to-white ring-1 ring-gray-100 p-4">
                    <div className="flex items-center gap-3.5">
                      {SIcon ? (
                        <span
                          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${service.gradient} text-white flex items-center justify-center shrink-0 shadow-lg`}
                        >
                          <SIcon className="w-7 h-7" />
                        </span>
                      ) : (
                        <span className="w-14 h-14 rounded-2xl bg-emerald-100 text-primary flex items-center justify-center shrink-0">
                          <Wrench className="w-7 h-7" />
                        </span>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-black text-gray-900 truncate">{providerCard.name}</p>
                        <p className="text-sm text-gray-500 truncate">{providerCard.serviceName}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-gray-400">حالتك الآن</span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${
                          providerCard.available !== false
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                            : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            providerCard.available !== false ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        {providerCard.available !== false ? 'متاح' : 'مشغول'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/provider/${providerCard.id}`)}
                    className="group mt-3 w-full flex items-center gap-3 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-500 text-white px-4 py-3.5 text-start shadow-lg shadow-emerald-500/25 hover:brightness-110 active:scale-[.99] transition"
                  >
                    <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Images className="w-5 h-5" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-sm">صفحتي العامة ومعرض أعمالي</span>
                      <span className="block text-[11px] text-white/80 mt-0.5">أضف صور وفيديوهات أعمالك ونصائحك للعملاء</span>
                    </span>
                    <ChevronLeft className="w-5 h-5 shrink-0 group-hover:-translate-x-1 transition" />
                  </button>
                  <PortfolioIntro
                    providerId={providerCard.id}
                    onOpen={() => navigate(`/provider/${providerCard.id}`)}
                  />
                </div>
              ) : null
            ) : (
              <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-5 md:p-6 ring-1 ring-amber-100 shadow-[0_12px_32px_-16px_rgba(245,158,11,.35)] animate-fade-up [animation-delay:160ms]">
                <div className="absolute -top-10 -end-10 w-32 h-32 rounded-full bg-amber-200/40 blur-2xl" />
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-[11px] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    فرصة دخل جديدة
                  </span>
                  <h2 className="font-display font-black text-lg text-gray-900 mt-3">هل تريد تقديم خدمة؟</h2>
                  <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
                    أنشئ ملفاً كمقدّم خدمة لاستقبال طلبات العملاء ومتابعتها وإدارتها.
                  </p>
                  <button
                    onClick={becomeProvider}
                    disabled={switching}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gray-900 text-white px-5 py-3 font-display font-bold shadow-lg shadow-gray-900/20 hover:bg-primary active:scale-[.98] transition disabled:opacity-50"
                  >
                    {switching ? <Spinner className="w-4 h-4 border-white/40 border-t-white" /> : <Wrench className="w-5 h-5" />}
                    كن مقدّم خدمة
                  </button>
                </div>
              </div>
            )}

            {/* لوحة الإدارة */}
            {isOwner && (
              <NavLink
                to="/admin"
                className="group relative overflow-hidden flex items-center gap-3.5 rounded-[28px] bg-gradient-to-br from-gray-900 via-emerald-950 to-emerald-800 p-5 text-white shadow-xl shadow-emerald-900/25 hover:shadow-2xl hover:-translate-y-0.5 transition animate-fade-up [animation-delay:200ms]"
              >
                <div className="absolute -top-12 -start-12 w-40 h-40 rounded-full bg-emerald-400/20 blur-2xl" />
                <span className="relative w-12 h-12 shrink-0 rounded-2xl bg-white/10 ring-1 ring-white/20 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-emerald-300" />
                </span>
                <div className="relative flex-1 min-w-0">
                  <p className="font-display font-black">لوحة إدارة خدمتي</p>
                  <p className="text-xs text-emerald-100/75 mt-1 leading-relaxed">
                    الإحصائيات وإدارة الطلبات ومقدّمي الخدمة والعملاء والخدمات
                  </p>
                </div>
                <span className="relative w-9 h-9 shrink-0 rounded-xl bg-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-emerald-900 transition">
                  <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition" />
                </span>
              </NavLink>
            )}

            {/* تسجيل الخروج */}
            <button
              onClick={signOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-red-600 ring-1 ring-red-100 px-5 py-3.5 font-display font-bold hover:bg-red-50 hover:ring-red-200 active:scale-[.98] transition animate-fade-up [animation-delay:240ms]"
            >
              <LogOut className="w-5 h-5" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </div>
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
