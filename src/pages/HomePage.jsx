import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MASTER } from '../config/shine.config'
import { useUser } from '../context/UserContext'
import { useTelegram } from '../hooks/useTelegram'
import InstagramLinks from '../components/InstagramLinks'
import { getNearestFreeSlots } from '../lib/api'
import { formatPrice, normalizeService } from '../lib/serviceUtils'

export default function HomePage() {
  const navigate = useNavigate()
  const { client } = useUser()
  const { user } = useTelegram()
  const firstName = client?.name?.split(' ')[0] ?? 'Гость'
  const photoUrl = user?.photo_url
  const [avatarError, setAvatarError] = useState(false)
  const [freeSlots, setFreeSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(true)
  const services = MASTER.services.map(normalizeService)
  const featuredServices = MASTER.categories
    .map((category) => services.find((service) => service.category === category))
    .filter(Boolean)
    .slice(0, 4)
  const popularServiceNames = [
    'Маникюр с покрытием',
    'Педикюр с покрытием',
    'Ламинирование ресниц',
    'Архитектура бровей',
    'Стрижка',
    'Вечерний макияж',
  ]
  const featuredIds = new Set(featuredServices.map((service) => service.id))
  const popularServices = popularServiceNames
    .map((name) => services.find((service) => service.name === name))
    .filter((service) => service && !featuredIds.has(service.id))
    .slice(0, 3)

  const fallbackPopularServices = services
    .filter((service) => !featuredIds.has(service.id))
    .slice(0, 3)

  const displayPopularServices = popularServices.length > 0
    ? popularServices
    : fallbackPopularServices

  useEffect(() => {
    getNearestFreeSlots(3)
      .then((slots) => setFreeSlots(slots))
      .catch(() => {})
      .finally(() => setSlotsLoading(false))
  }, [])

  return (
    <div className="min-h-screen pb-24" style={{ background: MASTER.bg }}>
      {/* HEADER */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <div
          className="h-10 w-10 flex-shrink-0 rounded-full flex items-center justify-center text-xl"
          style={{ background: '#FBEAF0', border: '1.5px solid #F4C0D1' }}
        >
          {MASTER.logo_emoji}
        </div>
        <div className="flex-1">
          <h2 className="text-sm font-medium" style={{ color: MASTER.accent }}>
            Привет, {firstName}! 👋
          </h2>
          <p className="text-xs" style={{ color: '#b89898' }}>
            {MASTER.greeting}
          </p>
        </div>
        <div
          className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full flex items-center justify-center text-xs font-medium"
          style={{ background: '#FBEAF0', color: MASTER.accent, border: '1px solid #F4C0D1' }}
        >
          {photoUrl && !avatarError ? (
            <img
              src={photoUrl}
              alt={firstName}
              className="h-full w-full object-cover"
              onError={(e) => {
                setAvatarError(true)
              }}
            />
          ) : (
            firstName.slice(0, 2).toUpperCase()
          )}
        </div>
      </div>

      {/* BANNER */}
      <div
        className="relative mx-4 mt-2 overflow-hidden rounded-2xl p-4"
        style={{ background: MASTER.accent, minHeight: '100px' }}
      >
        <div className="absolute right-[-8px] top-[-8px] h-24 w-24 rounded-full opacity-20" style={{ background: '#fff' }} />
        <div className="absolute bottom-[-16px] right-6 h-16 w-16 rounded-full opacity-20" style={{ background: '#fff' }} />
        <h3 className="relative z-10 text-base font-medium leading-snug text-white">
          {MASTER.banner.title}
        </h3>
        <p className="relative z-10 mt-1 text-xs text-white opacity-80">
          {MASTER.banner.subtitle}
        </p>
        <p
          className="relative z-10 mt-1 text-xs"
          style={{ color: 'rgba(255,255,255,0.7)' }}
        >
          Наши работы в Instagram ↓
        </p>
        <button
          onClick={() => navigate('/catalog')}
          className="relative z-10 mt-3 rounded-full bg-white px-3 py-1.5 text-xs font-medium"
          style={{ color: MASTER.accent }}
        >
          {MASTER.banner.cta} →
        </button>
      </div>

      <InstagramLinks title="Смотрите наши работы" />

      {/* БЛИЖАЙШИЕ СЛОТЫ */}
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h3 className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
          ⚡ Ближайшие слоты
        </h3>
        <button
          onClick={() => navigate('/catalog')}
          className="cursor-pointer text-xs"
          style={{ color: MASTER.accent }}
        >
          Все →
        </button>
      </div>
      {slotsLoading ? (
        <div className="flex gap-2 px-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-full"
              style={{
                background: '#F0D8D8',
                height: '32px',
                width: '110px',
                flexShrink: 0,
              }}
            />
          ))}
        </div>
      ) : freeSlots.length === 0 ? (
        <p className="px-4 text-xs" style={{ color: '#b89898' }}>
          Нет свободных слотов на ближайшие дни
        </p>
      ) : (
        <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 pb-1">
          {freeSlots.map((freeSlot, i) => (
            <button
              key={i}
              onClick={() => navigate('/catalog')}
              className="flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium"
              style={{ background: '#fff', border: '1px solid #F4C0D1', color: '#993556' }}
            >
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: MASTER.accent }} />
              {freeSlot.label}
            </button>
          ))}
        </div>
      )}

      {/* УСЛУГИ — сетка 2x2 */}
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h3 className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
          ✨ Услуги
        </h3>
        <span
          className="cursor-pointer text-xs"
          style={{ color: MASTER.accent }}
          onClick={() => navigate('/catalog')}
        >
          Все →
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 px-4">
        {featuredServices.map((service) => (
          <div
            key={service.id}
            onClick={() => navigate('/catalog')}
            className="cursor-pointer overflow-hidden rounded-2xl bg-white"
            style={{ border: '0.5px solid #F0D8D8' }}
          >
            <div className="h-20 w-full overflow-hidden" style={{ background: '#FBEAF0' }}>
              <img
                src={service.image_url}
                alt={service.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </div>
            <div className="p-2.5">
              <p className="text-xs font-medium leading-tight" style={{ color: '#3d2a2a' }}>
                {service.name}
              </p>
              <p className="mt-0.5 text-xs font-medium" style={{ color: MASTER.accent }}>
                {formatPrice(service.price, MASTER.currency)}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
                {service.duration} мин
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ПОПУЛЯРНОЕ */}
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h3 className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
          🔥 Популярное
        </h3>
        <span className="text-xs" style={{ color: '#b89898' }}>
          Часто выбирают
        </span>
      </div>
      <div className="flex flex-col gap-2 px-4">
        {displayPopularServices.map((service) => (
          <div
            key={service.id}
            onClick={() => navigate('/catalog')}
            className="flex cursor-pointer items-center gap-3 rounded-xl bg-white p-3"
            style={{ border: '0.5px solid #F0D8D8' }}
          >
            <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-xl" style={{ background: '#FBEAF0' }}>
              <img
                src={service.image_url}
                alt={service.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium" style={{ color: '#3d2a2a' }}>
                {service.name}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
                {service.duration} мин · {service.category}
              </p>
            </div>
            <p className="flex-shrink-0 text-xs font-medium" style={{ color: MASTER.accent }}>
              {formatPrice(service.price, MASTER.currency)}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
