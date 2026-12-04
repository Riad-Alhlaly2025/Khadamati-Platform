import { useEffect } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import {
  Home,
  ClipboardList,
  User as UserIcon,
  Sparkles,
  LogIn,
  ShieldCheck,
} from 'lucide-react'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ToastProvider } from './hooks/useToast'
import { ServicesProvider } from './hooks/useServices'
import { RegionsProvider } from './hooks/useRegions'
import { FullScreenLoader } from './components/Spinner'
import Avatar from './components/Avatar'
import HomePage from './pages/Home'
import ServiceProviders from './pages/ServiceProviders'
import ProviderDetail from './pages/ProviderDetail'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import OrderChat from './pages/OrderChat'
import Account from './pages/Account'
import Legal from './pages/Legal'
import Onboarding from './pages/Onboarding'
import ProviderProfile from './pages/ProviderProfile'
import AdminPanel from './admin/AdminPanel'

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ServicesProvider>
          <RegionsProvider>
            <HashRouter>
              <Root />
            </HashRouter>
          </RegionsProvider>
        </ServicesProvider>
      </ToastProvider>
    </AuthProvider>
  )
}

function Root() {
  const { user, profile, providerCard, loading } = useAuth()
  const location = useLocation()

  useEffect(() => {
    document.documentElement.setAttribute('lang', 'ar')
    document.documentElement.setAttribute('dir', 'rtl')
  }, [])

  if (loading) return <FullScreenLoader label="جارٍ التحميل…" />

  // لوحة الإدارة — هيكل مستقل بصلاحيات محمية
  if (location.pathname.startsWith('/admin')) return <AdminPanel />

  // بوابات الإعداد (شاشة كاملة بدون تنقّل)
  if (user && !profile) return <Onboarding />
  if (user && profile?.role === 'provider' && !providerCard) return <ProviderProfile />
  if (location.pathname === '/provider-profile') return <ProviderProfile />

  return <AppShell />
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-sm shadow-emerald-500/30">
        <Sparkles className="w-5 h-5" />
      </div>
      <span className="font-display font-black text-lg text-gray-900 leading-none">خدمتي</span>
    </div>
  )
}

function AppShell() {
  const { user, profile, isOwner } = useAuth()
  const isProvider = profile?.role === 'provider'

  const navItems = [
    { to: '/', label: 'الرئيسية', icon: Home },
    { to: '/orders', label: isProvider ? 'الطلبات' : 'طلباتي', icon: ClipboardList },
    ...(isOwner ? [{ to: '/admin', label: 'الإدارة', icon: ShieldCheck }] : []),
    { to: '/account', label: 'حسابي', icon: UserIcon },
  ]

  return (
    <div dir="rtl" className="h-full flex">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-l border-gray-100 bg-white">
        <div className="px-5 pt-6 pb-4">
          <Brand />
          <p className="text-xs text-gray-400 mt-2">خدمات منزلية موثوقة</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <SidebarAccount />
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden shrink-0 bg-white/90 backdrop-blur border-b border-gray-100 pt-[env(safe-area-inset-top,0px)]">
          <div className="flex items-center justify-between px-4 h-14">
            <Brand />
            <NavLink to="/account">
              {user ? (
                <Avatar name={profile?.name || user.displayName || user.email} size="sm" />
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <LogIn className="w-4 h-4" />
                  دخول
                </span>
              )}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-hidden">
          {/* مفتاح الجلسة: يُعيد تركيب الصفحات عند تغيّر المستخدم حتى لا تبقى
              أي بيانات في الذاكرة بعد انتهاء الجلسة أو تسجيل الخروج */}
          <Routes key={user?.id || 'guest'}>
            <Route path="/" element={<HomePage />} />
            <Route path="/service/:serviceId" element={<ServiceProviders />} />
            <Route path="/provider/:providerId" element={<ProviderDetail />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:orderId" element={<OrderDetail />} />
            <Route path="/orders/:orderId/chat" element={<OrderChat />} />
            <Route path="/account" element={<Account />} />
            <Route path="/legal/:slug" element={<Legal />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>
      </div>

      {/* Bottom nav — mobile */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-100"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className={navItems.length === 4 ? 'grid grid-cols-4' : 'grid grid-cols-3'}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 transition ${
                  isActive ? 'text-primary' : 'text-gray-400'
                }`
              }
            >
              <item.icon className="w-6 h-6" />
              <span className="text-[11px] font-semibold">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

function SidebarAccount() {
  const { user, profile, signIn } = useAuth()
  if (!user) {
    return (
      <button
        onClick={signIn}
        className="w-full flex items-center gap-2.5 rounded-xl bg-primary text-white px-3.5 py-3 text-sm font-semibold hover:bg-emerald-700 transition"
      >
        <LogIn className="w-5 h-5" />
        تسجيل الدخول
      </button>
    )
  }
  return (
    <NavLink
      to="/account"
      className="flex items-center gap-3 rounded-xl p-2 hover:bg-gray-50 transition"
    >
      <Avatar name={profile?.name || user.displayName || user.email} size="md" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate">
          {profile?.name || user.displayName || 'مستخدم'}
        </p>
        <p className="text-xs text-gray-400">
          {profile?.role === 'provider' ? 'مقدّم خدمة' : 'عميل'}
        </p>
      </div>
    </NavLink>
  )
}
