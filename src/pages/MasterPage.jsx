import { useState, useEffect } from 'react'
import { useUser } from '../context/UserContext'
import { MASTER } from '../config/shine.config'
import { supabase } from '../lib/supabase'
import { createBooking, getClients, getServices } from '../lib/api'
import { formatPrice, getCapacityInfo } from '../lib/serviceUtils'

async function getMasterBookings() {
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      clients ( id, name, username, tg_id ),
      booking_services (
        service_id,
        services ( id, name, category, price, duration )
      )
    `)
    .eq('master_id', MASTER.master_tg_id)
    .order('date', { ascending: true })
    .order('time_slot', { ascending: true })

  if (error) throw error
  return data
}

async function updateBookingStatus(id, status) {
  const { error } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', id)
    .eq('master_id', MASTER.master_tg_id)

  if (error) throw error
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  })
}

function isToday(dateStr) {
  const today = new Date().toISOString().split('T')[0]
  return dateStr === today
}

function isFuture(dateStr) {
  const today = new Date().toISOString().split('T')[0]
  return dateStr >= today
}

function generateSlots(start, end) {
  const slots = []
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  let h = sh
  let m = sm

  while (h * 60 + m < eh * 60 + em) {
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    m += 30
    if (m >= 60) {
      h += 1
      m -= 60
    }
  }

  return slots
}

const STATUS_LABELS = {
  upcoming: { label: 'Предстоит', color: '#D4537E', bg: '#FBEAF0' },
  done: { label: 'Завершено', color: '#3B6D11', bg: '#F0F7F0' },
  cancelled: { label: 'Отменено', color: '#888', bg: '#F5F5F5' },
}

export default function MasterPage() {
  const { client } = useUser()
  const [tab, setTab] = useState('today')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [services, setServices] = useState([])
  const [clients, setClients] = useState([])
  const [formService, setFormService] = useState(null)
  const [formLevel, setFormLevel] = useState(null)
  const [formDate, setFormDate] = useState('')
  const [formTime, setFormTime] = useState('')
  const [formName, setFormName] = useState('')
  const [formSaving, setFormSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    revenue: 0,
  })

  const isMaster = client?.tg_id === MASTER.master_tg_id || true

  function applyBookings(rows) {
    const safeRows = rows ?? []
    setBookings(safeRows)

    const upcoming = safeRows.filter((booking) => booking.status !== 'cancelled')
    const todayList = upcoming.filter((booking) => isToday(booking.date))
    const revenue = upcoming
      .filter((booking) => booking.status === 'done')
      .reduce((sum, booking) => sum + (booking.total ?? 0), 0)

    setStats({
      total: upcoming.length,
      today: todayList.length,
      revenue,
    })
  }

  function resetForm() {
    setShowForm(false)
    setFormService(null)
    setFormLevel(null)
    setFormDate('')
    setFormTime('')
    setFormName('')
    setFormError(null)
  }

  useEffect(() => {
    if (!isMaster) return

    getMasterBookings()
      .then((data) => applyBookings(data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [isMaster])

  useEffect(() => {
    if (!showForm) return

    getServices()
      .then((data) => setServices(data ?? []))
      .catch(console.error)

    getClients()
      .then((data) => setClients(data ?? []))
      .catch(console.error)
  }, [showForm])

  async function handleStatus(id, status) {
    try {
      await updateBookingStatus(id, status)
      setBookings((prev) =>
        prev.map((booking) => (booking.id === id ? { ...booking, status } : booking))
      )
    } catch (e) {
      console.error('Status update error:', e)
    }
  }

  async function handleManualBooking() {
    const normalizedName = formName.trim()

    if (!formService || !formDate || !formTime || !normalizedName) {
      setFormError('Заполните все поля')
      return
    }

    if (formService.service_options?.length > 0 && !formLevel) {
      setFormError('Выберите уровень специалиста')
      return
    }

    setFormSaving(true)
    setFormError(null)

    try {
      const level = formLevel
        ? formService.service_options?.find((option) => option.id === parseInt(formLevel, 10))
        : null
      const price = level ? level.price : formService.price ?? 0
      const { capacity_group, capacity } = getCapacityInfo(formService, level)

      let clientData = clients.find(
        (item) => item.name?.trim().toLowerCase() === normalizedName.toLowerCase()
      ) ?? null

      if (!clientData) {
        const { data, error } = await supabase
          .from('clients')
          .upsert({
            tg_id: Date.now(),
            name: normalizedName,
            username: null,
            master_id: MASTER.master_tg_id,
          })
          .select()
          .single()

        if (error) throw error
        clientData = data
      }

      await createBooking({
        clientId: clientData?.id ?? null,
        serviceIds: [formService.id],
        date: formDate,
        timeSlot: formTime,
        total: price,
        capacityGroup: capacity_group,
        capacity,
      })

      const updated = await getMasterBookings()
      applyBookings(updated)

      if (clientData && !clients.some((item) => item.id === clientData.id)) {
        setClients((prev) => [...prev, clientData].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')))
      }

      resetForm()
    } catch (e) {
      console.error('Manual booking error:', e)
      setFormError('Ошибка при создании записи')
    } finally {
      setFormSaving(false)
    }
  }

  const filtered = bookings.filter((booking) => {
    if (tab === 'today') return isToday(booking.date) && booking.status !== 'cancelled'
    if (tab === 'upcoming') return isFuture(booking.date) && booking.status === 'upcoming'
    if (tab === 'all') return true
    return true
  })

  if (loading) {
    return (
      <div className="min-h-screen px-4 pb-24 pt-4" style={{ background: MASTER.bg }}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="mb-3 animate-pulse rounded-2xl bg-white"
            style={{ border: '0.5px solid #F0D8D8', height: '120px' }}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: MASTER.bg }}>
      {/* HEADER */}
      <div className="px-4 pb-2 pt-4">
        <h1 className="text-base font-medium" style={{ color: '#3d2a2a' }}>
          Панель мастера
        </h1>
        <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
          {MASTER.studio}
        </p>
      </div>

      {/* СТАТИСТИКА */}
      <div className="mb-4 grid grid-cols-3 gap-2 px-4">
        {[
          { label: 'Сегодня', value: stats.today },
          { label: 'Всего', value: stats.total },
          { label: 'Выручка', value: formatPrice(stats.revenue, MASTER.currency) },
        ].map((stat, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3"
            style={{ border: '0.5px solid #F0D8D8' }}
          >
            <p className="text-base font-medium" style={{ color: MASTER.accent }}>
              {stat.value}
            </p>
            <p className="text-xs" style={{ color: '#b89898' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 px-4">
        <button
          onClick={() => setShowForm(true)}
          className="w-full rounded-2xl py-3 text-sm font-medium"
          style={{ background: MASTER.accent, color: '#fff' }}
        >
          + Добавить запись вручную
        </button>
      </div>

      {/* ТАБЫ */}
      <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 pb-3">
        {[
          { key: 'today', label: 'Сегодня' },
          { key: 'upcoming', label: 'Предстоящие' },
          { key: 'all', label: 'Все записи' },
        ].map((tabItem) => (
          <button
            key={tabItem.key}
            onClick={() => setTab(tabItem.key)}
            className="flex-shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium"
            style={{
              background: tab === tabItem.key ? MASTER.accent : '#fff',
              color: tab === tabItem.key ? '#fff' : '#993556',
              border: tab === tabItem.key ? 'none' : '1px solid #F4C0D1',
            }}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {/* СПИСОК ЗАПИСЕЙ */}
      <div className="flex flex-col gap-3 px-4">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12">
            <div className="text-3xl">📋</div>
            <p className="text-sm" style={{ color: '#b89898' }}>
              Записей нет
            </p>
          </div>
        )}

        {filtered.map((booking) => {
          const service = booking.booking_services?.[0]?.services
          const clientData = booking.clients
          const statusInfo = STATUS_LABELS[booking.status] ?? STATUS_LABELS.upcoming

          return (
            <div
              key={booking.id}
              className="overflow-hidden rounded-2xl bg-white"
              style={{ border: '0.5px solid #F0D8D8' }}
            >
              {/* Статус бар */}
              <div
                className="flex items-center justify-between px-3 py-1.5"
                style={{ background: statusInfo.bg }}
              >
                <span className="text-xs font-medium" style={{ color: statusInfo.color }}>
                  {isToday(booking.date) ? '● Сегодня' : formatDate(booking.date)}
                </span>
                <span className="text-xs font-medium" style={{ color: statusInfo.color }}>
                  {statusInfo.label}
                </span>
              </div>

              {/* Основная инфо */}
              <div className="p-3">
                <div className="mb-2 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#3d2a2a' }}>
                      {clientData?.name ?? 'Клиент'}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
                      {clientData?.username ? `@${clientData.username}` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-medium" style={{ color: MASTER.accent }}>
                    {booking.time_slot?.slice(0, 5)}
                  </p>
                </div>

                {service && (
                  <div
                    className="flex items-center justify-between py-2"
                    style={{ borderTop: '0.5px solid #F0D8D8' }}
                  >
                    <div>
                      <p className="text-xs font-medium" style={{ color: '#3d2a2a' }}>
                        {service.name}
                      </p>
                      <p className="mt-0.5 text-xs" style={{ color: '#b89898' }}>
                        {service.duration} мин
                      </p>
                    </div>
                    <p className="text-xs font-medium" style={{ color: MASTER.accent }}>
                      {formatPrice(booking.total, MASTER.currency)}
                    </p>
                  </div>
                )}

                {/* Кнопки действий */}
                {booking.status === 'upcoming' && (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => handleStatus(booking.id, 'done')}
                      className="flex-1 rounded-xl py-2 text-xs font-medium"
                      style={{ background: MASTER.accent, color: '#fff' }}
                    >
                      Завершить
                    </button>
                    <button
                      onClick={() => handleStatus(booking.id, 'cancelled')}
                      className="flex-1 rounded-xl py-2 text-xs font-medium"
                      style={{
                        background: '#fff',
                        color: '#b89898',
                        border: '0.5px solid #F0D8D8',
                      }}
                    >
                      Отменить
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {showForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'flex-end',
          }}
        >
          <div
            className="w-full rounded-t-3xl p-5"
            style={{ background: '#FDF6F0', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium" style={{ color: '#3d2a2a' }}>
                Новая запись
              </h2>
              <button
                onClick={resetForm}
                className="text-sm"
                style={{ color: '#b89898' }}
              >
                Закрыть
              </button>
            </div>

            <div className="mb-3">
              <p className="mb-1 text-xs" style={{ color: '#b89898' }}>
                Имя клиента
              </p>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Например: Алия"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: '#fff', border: '0.5px solid #F0D8D8', color: '#3d2a2a' }}
              />
            </div>

            <div className="mb-3">
              <p className="mb-1 text-xs" style={{ color: '#b89898' }}>
                Услуга
              </p>
              <select
                value={formService?.id ?? ''}
                onChange={(e) => {
                  const selectedService = services.find((service) => service.id === parseInt(e.target.value, 10))
                  setFormService(selectedService ?? null)
                  setFormLevel(null)
                }}
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: '#fff', border: '0.5px solid #F0D8D8', color: '#3d2a2a' }}
              >
                <option value="">Выберите услугу</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            {formService?.service_options?.length > 0 && (
              <div className="mb-3">
                <p className="mb-1 text-xs" style={{ color: '#b89898' }}>
                  Уровень специалиста
                </p>
                <select
                  value={formLevel ?? ''}
                  onChange={(e) => setFormLevel(e.target.value || null)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                  style={{ background: '#fff', border: '0.5px solid #F0D8D8', color: '#3d2a2a' }}
                >
                  <option value="">Выберите уровень</option>
                  {formService.service_options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label} — {formatPrice(option.price, MASTER.currency)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mb-3">
              <p className="mb-1 text-xs" style={{ color: '#b89898' }}>Дата</p>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: '#fff', border: '0.5px solid #F0D8D8', color: '#3d2a2a' }}
              />
            </div>

            <div className="mb-4">
              <p className="mb-1 text-xs" style={{ color: '#b89898' }}>Время</p>
              <select
                value={formTime}
                onChange={(e) => setFormTime(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: '#fff', border: '0.5px solid #F0D8D8', color: '#3d2a2a' }}
              >
                <option value="">Выберите время</option>
                {generateSlots(MASTER.working_hours.start, MASTER.working_hours.end).map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>

            {formService && (
              <div className="mb-4 rounded-xl p-3" style={{ background: '#FBEAF0' }}>
                <div className="flex justify-between text-sm">
                  <span style={{ color: '#b89898' }}>Стоимость</span>
                  <span className="font-medium" style={{ color: MASTER.accent }}>
                    {formatPrice(
                      formLevel
                        ? formService.service_options?.find(
                            (option) => option.id === parseInt(formLevel, 10)
                          )?.price ?? formService.price
                        : formService.price ?? 0,
                      MASTER.currency
                    )}
                  </span>
                </div>
              </div>
            )}

            {formError && (
              <p className="mb-3 text-center text-xs" style={{ color: '#E24B4A' }}>
                {formError}
              </p>
            )}

            <button
              onClick={handleManualBooking}
              disabled={formSaving}
              className="w-full rounded-2xl py-3 text-sm font-medium"
              style={{
                background: formSaving ? '#F0D8D8' : MASTER.accent,
                color: formSaving ? '#b89898' : '#fff',
              }}
            >
              {formSaving ? 'Сохраняем...' : 'Создать запись'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
