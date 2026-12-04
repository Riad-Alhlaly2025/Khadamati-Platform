import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wrench, ShieldCheck, Clock, Star, Search, X, SearchX, LayoutGrid } from 'lucide-react'
import ServiceCard from '../components/ServiceCard'
import FeaturedServiceCard from '../components/FeaturedServiceCard'
import EmptyState from '../components/EmptyState'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useServices } from '../hooks/useServices'
import { useServiceStats } from '../hooks/useServiceStats'
import { useRegions } from '../hooks/useRegions'
import RegionCardsStrip from '../components/RegionCardsStrip'

/** تبسيط النص العربي للبحث: همزات + تاء مربوطة + تشكيل. */
function normalize(text) {
  return String(text || '')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim()
}

export default function Home() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { activeServices, loading: servicesLoading } = useServices()
  const { selectedId: regionId } = useRegions()
  const { getStats } = useServiceStats(regionId)
  const [query, setQuery] = useState('')

  const firstName =
    profile?.name?.split(/\s+/)[0] || user?.displayName?.split(/\s+/)[0] || ''

  const q = normalize(query)

  const filtered = useMemo(() => {
    if (!q) return activeServices
    return activeServices.filter((s) =>
      [s.name, s.tagline, s.description].some((v) => normalize(v).includes(q)),
    )
  }, [activeServices, q])

  // أبرز الخدمات: الأعلى توفراً لدى المقدّمين ثم الأعلى تقييماً — بيانات حقيقية فقط.
  const featured = useMemo(() => {
    if (activeServices.length < 4) return []
    return [...activeServices]
      .map((s) => ({ service: s, stats: getStats(s.id) }))
      .sort((a, b) => {
        const diff = (b.stats?.available || 0) - (a.stats?.available || 0)
        if (diff !== 0) return diff
        const rate = (b.stats?.rating || 0) - (a.stats?.rating || 0)
        if (rate !== 0) return rate
        return (a.service.sortOrder || 0) - (b.service.sortOrder || 0)
      })
      .slice(0, 4)
  }, [activeServices, getStats])

  const searching = q.length > 0

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      <div className="max-w-5xl mx-auto w-full px-4 md:px-8 pt-5 pb-10">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 text-white p-6 md:p-9 shadow-lg shadow-emerald-500/20">
          <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-16 -right-6 w-52 h-52 rounded-full bg-teal-300/20 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 rounded-full px-3 py-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              خدمات منزلية موثوقة
            </span>
            <h1 className="font-display font-black text-2xl md:text-4xl leading-tight mt-3">
              {firstName ? `مرحباً، ${firstName} 👋` : 'خدمتك بين يديك'}
            </h1>
            <p className="mt-2 text-emerald-50/90 text-sm md:text-base max-w-md leading-relaxed">
              اطلب فنيّاً متخصصاً لبيتك في دقائق — كهرباء، سباكة، نجارة، تنظيف، دهان وتكييف.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { icon: Clock, label: 'حجز سريع' },
                { icon: Star, label: 'فنيّون مقيّمون' },
                { icon: ShieldCheck, label: 'متابعة لحظية' },
              ].map((f) => (
                <span
                  key={f.label}
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-white/15 rounded-full px-3 py-1.5"
                >
                  <f.icon className="w-3.5 h-3.5" />
                  {f.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* المناطق — شريط أفقي من بطاقات بيضاوية صغيرة بين الترحيب والبحث */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <h2 className="font-display font-bold text-sm text-gray-800">منطقتك</h2>
            <span className="text-[11px] text-gray-400">مرّر لاختيار منطقة أخرى</span>
          </div>
          <RegionCardsStrip layout="pills" />
        </div>

        {/* شريط البحث — يلتصق بأعلى الشاشة أثناء التمرير */}
        <div className="sticky top-0 z-20 -mx-4 md:-mx-8 px-4 md:px-8 py-3 bg-white/85 backdrop-blur-md">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن خدمة… كهربائي، سباك، تنظيف"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="البحث عن خدمة"
              className="w-full rounded-2xl bg-white ring-1 ring-gray-200 shadow-sm focus:ring-2 focus:ring-primary/40 ps-12 pe-11 py-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* الخدمات المميزة — شريط أفقي على الجوال وشبكة على الكمبيوتر */}
        {!searching && featured.length > 0 && (
          <section className="mt-3 md:mt-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-gray-900">خدمات مميزة</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  الأكثر توفراً لدى مقدّمي الخدمة في منطقتك
                </p>
              </div>
            </div>

            <div className="-mx-4 md:mx-0 px-4 md:px-0 mt-3 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4 md:overflow-visible md:pb-0">
              {featured.map(({ service, stats }, i) => (
                <FeaturedServiceCard
                  key={service.id}
                  service={service}
                  stats={stats}
                  index={i}
                  badge={i === 0 && (stats?.available || 0) > 0 ? 'الأكثر توفراً' : null}
                  onClick={() => navigate(`/service/${service.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        {/* كل الخدمات */}
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display font-bold text-xl text-gray-900 flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-primary" />
              {searching ? 'نتائج البحث' : 'اختر الخدمة'}
            </h2>
            <span className="text-sm text-gray-400">
              {filtered.length} {filtered.length === 1 ? 'خدمة' : 'خدمات'}
            </span>
          </div>

          {servicesLoading && activeServices.length === 0 ? (
            <div className="flex justify-center py-16">
              <Spinner className="w-8 h-8" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="لا توجد خدمة بهذا الاسم"
              description={`لم نجد خدمة تطابق «${query}». جرّب كلمة أخرى مثل: كهرباء، سباكة أو تنظيف.`}
              action={
                <button
                  onClick={() => setQuery('')}
                  className="rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm hover:bg-emerald-700 transition"
                >
                  مسح البحث
                </button>
              }
            />
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {filtered.map((service, i) => {
                const st = getStats(service.id)
                return (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    index={i}
                    providerCount={st ? st.providers : undefined}
                    minPrice={st ? st.minPrice : undefined}
                    onClick={() => navigate(`/service/${service.id}`)}
                  />
                )
              })}
            </div>
          )}
        </section>

        {/* Trust strip */}
        <div className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-primary flex items-center justify-center shrink-0">
            <Wrench className="w-6 h-6" />
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            جميع الطلبات تُحفظ وتُتابَع لحظياً، ويمكنك التواصل مباشرة مع مقدّم الخدمة عبر الهاتف.
          </p>
        </div>
      </div>
    </div>
  )
}
