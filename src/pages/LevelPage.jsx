import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MASTER } from '../config/shine.config'
import { getServices } from '../lib/api'
import { formatPrice } from '../lib/serviceUtils'

export default function LevelPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const serviceId = parseInt(params.get('serviceId'), 10)
  const [service, setService] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getServices()
      .then((data) => {
        const found = data.find((item) => item.id === serviceId)
        if (!found) {
          navigate('/catalog')
          return
        }
        setService(found)
      })
      .catch(() => navigate('/catalog'))
      .finally(() => setLoading(false))
  }, [navigate, serviceId])

  function handleLevel(option) {
    navigate(`/booking?serviceId=${service.id}&levelKey=${option.id}`)
  }

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: MASTER.bg }}
      >
        <div className="text-3xl animate-bounce">{MASTER.logo_emoji}</div>
      </div>
    )
  }

  if (!service) return null

  const options = service.service_options ?? []

  return (
    <div className="min-h-screen pb-24" style={{ background: MASTER.bg }}>
      <div className="px-4 pb-2 pt-4">
        <h1 className="text-base font-medium" style={{ color: '#3d2a2a' }}>
          Выбор специалиста
        </h1>
        <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
          {service.name}
        </p>
      </div>

      <div
        className="mx-4 mb-4 overflow-hidden rounded-2xl bg-white"
        style={{ border: '0.5px solid #F0D8D8' }}
      >
        <div className="h-28 w-full overflow-hidden" style={{ background: '#FBEAF0' }}>
          <img
            src={service.image_url}
            alt={service.name}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        </div>
        <div className="p-3">
          <p className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
            {service.name}
          </p>
          <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
            {service.category}
          </p>
        </div>
      </div>

      <div className="px-4">
        <h3 className="mb-3 text-sm font-medium" style={{ color: '#3d2a2a' }}>
          Выберите уровень мастера
        </h3>
        <div className="flex flex-col gap-3">
          {options.map((option) => (
            <button
              key={option.id}
              onClick={() => handleLevel(option)}
              className="bg-white w-full rounded-2xl p-4 text-left"
              style={{ border: '0.5px solid #F0D8D8' }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: '#b89898' }}>
                    {option.duration_min} мин
                  </p>
                </div>
                <div className="ml-3 text-right">
                  <p className="text-base font-medium" style={{ color: MASTER.accent }}>
                    {formatPrice(option.price, MASTER.currency)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
