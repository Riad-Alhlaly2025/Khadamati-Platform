import { useState } from 'react'
import { useParams, useNavigate, NavLink } from 'react-router-dom'
import { ArrowRight, CalendarDays, FileQuestion, Mail, Copy, Check, Headphones } from 'lucide-react'

const SUPPORT_EMAIL = 'ryadsalhalhlaly@gmail.com'

function SupportCard() {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="mt-6 rounded-[28px] bg-gradient-to-br from-emerald-50 to-white p-5 md:p-6 ring-1 ring-emerald-100">
      <div className="flex items-start gap-3">
        <span className="w-12 h-12 shrink-0 rounded-2xl bg-primary text-white flex items-center justify-center">
          <Headphones className="w-6 h-6" />
        </span>
        <div className="min-w-0">
          <p className="font-display font-black text-gray-900">الدعم الفني والتواصل الرسمي</p>
          <p className="text-sm text-gray-600 mt-1 leading-6">لأي استفسار أو مشكلة تقنية أو ملاحظة حول هذه السياسات، راسلنا على البريد التالي:</p>
        </div>
      </div>
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('دعم فني - خدمتي')}`}
          dir="ltr"
          className="flex-1 min-w-0 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-white px-4 py-3 text-sm font-bold hover:bg-emerald-700 transition"
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span className="truncate">{SUPPORT_EMAIL}</span>
        </a>
        <button
          onClick={copy}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:ring-primary hover:text-primary transition"
        >
          {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          {copied ? 'تم النسخ' : 'نسخ البريد'}
        </button>
      </div>
    </div>
  )
}
import { getLegalPage, LEGAL_PAGES, LEGAL_UPDATED } from '../data/legal'

export default function Legal() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const page = getLegalPage(slug)

  function back() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/account')
  }

  if (!page) {
    return (
      <div className="h-full overflow-y-auto pb-24 md:pb-0 flex items-center justify-center px-6">
        <div className="text-center">
          <span className="w-16 h-16 mx-auto rounded-3xl bg-gray-100 text-gray-400 flex items-center justify-center">
            <FileQuestion className="w-8 h-8" />
          </span>
          <p className="font-display font-bold text-gray-900 mt-4">الصفحة غير موجودة</p>
          <button onClick={() => navigate('/account')} className="mt-4 rounded-2xl bg-primary text-white px-5 py-3 font-bold hover:bg-emerald-700 transition">
            العودة إلى حسابي
          </button>
        </div>
      </div>
    )
  }

  const Icon = page.icon

  return (
    <div key={page.slug} className="h-full overflow-y-auto pb-28 md:pb-10">
      {/* الرأس */}
      <div className={`relative overflow-hidden bg-gradient-to-br ${page.tone}`}>
        <div className="absolute -top-20 -end-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative max-w-3xl mx-auto w-full px-4 md:px-8 pt-4 md:pt-8 pb-14">
          <button
            onClick={back}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 backdrop-blur ring-1 ring-white/25 text-white px-3 py-2 text-sm font-semibold hover:bg-white/25 transition"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
          <div className="mt-6 flex items-center gap-4 animate-fade-up">
            <span className="w-14 h-14 shrink-0 rounded-2xl bg-white/20 ring-1 ring-white/30 text-white flex items-center justify-center">
              <Icon className="w-7 h-7" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display font-black text-2xl md:text-3xl text-white">{page.title}</h1>
              <p className="text-white/80 text-sm mt-1 inline-flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" />
                آخر تحديث: {LEGAL_UPDATED}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* المحتوى */}
      <div className="relative -mt-8 max-w-3xl mx-auto w-full px-4 md:px-8">
        <article className="rounded-[28px] bg-white p-5 md:p-8 ring-1 ring-gray-100 shadow-[0_12px_32px_-16px_rgba(15,23,42,.15)] space-y-6">
          {page.sections.map((s, i) => (
            <section key={s.h} className="animate-fade-up" style={{ animationDelay: `${80 + i * 40}ms` }}>
              <h2 className="font-display font-black text-gray-900 text-base md:text-lg flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-primary" />
                {s.h}
              </h2>
              {s.p && <p className="mt-2 text-[15px] leading-8 text-gray-600">{s.p}</p>}
              {s.list && (
                <ul className="mt-2 space-y-2">
                  {s.list.map((li) => (
                    <li key={li} className="flex gap-2.5 text-[15px] leading-7 text-gray-600">
                      <span className="mt-3 w-1.5 h-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{li}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <SupportCard />

        {/* صفحات أخرى */}
        <div className="mt-6">
          <p className="text-xs font-bold text-gray-400 mb-2 px-1">صفحات أخرى</p>
          <div className="flex flex-wrap gap-2">
            {LEGAL_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <NavLink
                key={p.slug}
                to={`/legal/${p.slug}`}
                replace
                className="rounded-full bg-white ring-1 ring-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:ring-primary hover:text-primary transition"
              >
                {p.title}
              </NavLink>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
