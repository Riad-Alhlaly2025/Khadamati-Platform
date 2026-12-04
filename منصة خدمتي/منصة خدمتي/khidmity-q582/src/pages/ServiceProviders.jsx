import { useParams, useNavigate } from 'react-router-dom'
import { ChevronRight, SearchX } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { useServices } from '../hooks/useServices'
import ProviderCard from '../components/ProviderCard'
import EmptyState from '../components/EmptyState'
import { Spinner } from '../components/Spinner'
import { useProviderRatings } from '../hooks/useProviderRatings'
import { useRegions } from '../hooks/useRegions'
import { regionOf } from '../data/regions'
import RegionPicker from '../components/RegionPicker'

export default function ServiceProviders() {
  const { serviceId } = useParams()
  const navigate = useNavigate()
  const { byId } = useServices()
  const service = byId(serviceId)
  const { getRating, error: ratingsError, retry: retryRatings } = useProviderRatings()
  const { selectedId: regionId, selected: region } = useRegions()

  const { data: providers, loading } = useLiveShared('providers', {
    order: '-createdAt',
  })

  const Icon = service?.icon

  // مقدّمو هذه الخدمة في منطقة العميل فقط
  const filtered = (providers || []).filter(
    (p) => p.serviceId === serviceId && regionOf(p) === regionId,
  )
  const available = filtered.filter((p) => p.available !== false)

  if (!service) {
    return (
      <EmptyState
        icon={SearchX}
        title="الخدمة غير موجودة"
        description="لم نتمكن من العثور على هذه الخدمة."
        action={
          <button
            onClick={() => navigate('/')}
            className="rounded-xl bg-primary text-white px-5 py-2.5 font-semibold text-sm"
          >
            العودة للرئيسية
          </button>
        }
      />
    )
  }

  return (
    <div className="h-full overflow-y-auto pb-24 md:pb-0">
      <div className="max-w-5xl mx-auto w-full px-4 md:px-8 py-5 pb-10">
        {/* Back */}
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary font-medium"
        >
          <ChevronRight className="w-4 h-4" />
          الرجوع
        </button>

        {/* Header */}
        <div className="mt-3 flex items-center gap-4">
          {Icon && (
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${service.gradient} text-white flex items-center justify-center shadow-md`}
            >
              <Icon className="w-8 h-8" />
            </div>
          )}
          <div>
            <h1 className="font-display font-black text-2xl text-gray-900">{service.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">{service.description}</p>
          </div>
        </div>

        <div className="mt-5">
          <RegionPicker />
        </div>

        <div className="mt-5 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-gray-900">
            مقدّمو الخدمة المتاحون
          </h2>
          <span className="text-sm text-gray-400">{available.length} متاح</span>
        </div>

        {ratingsError && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-red-50 ring-1 ring-red-100 px-4 py-2.5">
            <p className="text-xs text-red-700">تعذّر تحميل التقييمات — تحقّق من الاتصال.</p>
            <button
              onClick={retryRatings}
              className="shrink-0 rounded-xl bg-white ring-1 ring-red-200 px-3 py-1.5 text-xs font-bold text-red-600"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* List */}
        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner className="w-8 h-8" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="لا يوجد مقدّمو خدمة في منطقتك"
              description={`لا يوجد حالياً مقدّم خدمة في مجال «${service.name}» في «${region?.name || 'منطقتك'}». جرّب منطقة أخرى أو عد لاحقاً.`}
            />
          ) : (
            filtered.map((p, i) => (
              <ProviderCard
                key={p.id}
                provider={p}
                rating={getRating(p.id)}
                index={i}
                onClick={() => navigate(`/provider/${p.id}`)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
