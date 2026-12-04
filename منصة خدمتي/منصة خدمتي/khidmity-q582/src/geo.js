// أدوات مشتركة لموقع الطلب — تُستخدم في نموذج الطلب وفي كل شاشات العرض.
// لا تعدّل أي بيانات قائمة: الطلبات القديمة التي لا تحمل إحداثيات تعمل كما هي
// ويعود الزر فيها إلى البحث بالعنوان النصي.

/** إحداثيات صالحة من الطلب أو null إن لم تكن موجودة/صحيحة. */
export function orderCoords(order) {
  const lat = Number(order?.latitude)
  const lng = Number(order?.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (order?.latitude === null || order?.longitude === null) return null
  if (lat < -90 || lat > 90) return null
  if (lng < -180 || lng > 180) return null
  if (lat === 0 && lng === 0) return null
  return { lat, lng }
}

/** رابط خرائط جوجل: دبوس على الإحداثيات إن وُجدت، وإلا بحث بالعنوان النصي. */
export function googleMapsUrl(order) {
  const c = orderCoords(order)
  if (c) return `https://www.google.com/maps?q=${c.lat},${c.lng}`
  const q = String(order?.location || '').trim()
  if (!q) return null
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/** نص الإحداثيات للعرض/النسخ. */
export function coordsText(lat, lng) {
  return `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`
}
