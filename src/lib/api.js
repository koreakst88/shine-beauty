import { supabase } from './supabase'
import { MASTER } from '../config/shine.config'

export async function getServices() {
  const { data, error } = await supabase
    .from('services')
    .select('*, service_options(*)')
    .eq('is_active', true)
    .eq('master_id', MASTER.master_tg_id)
    .order('id')

  if (error) throw error
  return data
}

export async function getClients() {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('master_id', MASTER.master_tg_id)
    .order('name')

  if (error) throw error
  return data
}

export async function upsertClient({ tg_id, name, username }) {
  const { data, error } = await supabase
    .from('clients')
    .upsert(
      { tg_id, name, username, master_id: MASTER.master_tg_id },
      { onConflict: 'tg_id', ignoreDuplicates: false }
    )
    .select('*')
    .single()

  if (error) {
    console.error('upsertClient error:', error)
    throw error
  }
  console.log('upsertClient result:', data)
  return data
}

export async function getClientBookings(clientId) {
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      booking_services (
        service_id,
        services ( id, name, category, price, duration, image_url )
      )
    `)
    .eq('client_id', clientId)
    .eq('master_id', MASTER.master_tg_id)
    .order('date', { ascending: false })

  if (error) throw error
  return data
}

export async function createBooking({
  clientId,
  serviceIds,
  date,
  timeSlot,
  total,
  capacityGroup = 'default',
  capacity = 1,
}) {
  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .insert({
      client_id: clientId,
      date,
      time_slot: timeSlot,
      total,
      master_id: MASTER.master_tg_id,
      capacity_group: capacityGroup,
      capacity,
    })
    .select()
    .single()

  if (bookingError) throw bookingError

  const links = serviceIds.map((sid) => ({
    booking_id: booking.id,
    service_id: sid,
  }))

  const { error: linkError } = await supabase
    .from('booking_services')
    .insert(links)

  if (linkError) throw linkError

  return booking
}

export async function cancelBooking(bookingId) {
  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId)
    .eq('master_id', MASTER.master_tg_id)

  if (error) throw error
}

export async function getBookedSlots(date, capacityGroup = 'default', capacity = 1) {
  const { data, error } = await supabase
    .from('bookings')
    .select('time_slot, capacity_group')
    .eq('date', date)
    .eq('master_id', MASTER.master_tg_id)
    .eq('capacity_group', capacityGroup)
    .neq('status', 'cancelled')

  if (error) throw error

  const slotCounts = {}
  data.forEach((booking) => {
    const slot = booking.time_slot.slice(0, 5)
    slotCounts[slot] = (slotCounts[slot] ?? 0) + 1
  })

  return Object.entries(slotCounts)
    .filter(([, count]) => count >= capacity)
    .map(([slot]) => slot)
}

export async function getNearestFreeSlots(count = 3) {
  const today = new Date()
  const dates = []

  for (let i = 0; i < 4; i += 1) {
    const date = new Date(today)
    date.setDate(today.getDate() + i)
    dates.push(date.toISOString().split('T')[0])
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

  const allSlots = generateSlots(
    MASTER.working_hours.start,
    MASTER.working_hours.end
  )

  const now = new Date()
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const freeSlots = []

  for (const dateStr of dates) {
    const { data, error } = await supabase
      .from('bookings')
      .select('time_slot, capacity_group')
      .eq('date', dateStr)
      .eq('master_id', MASTER.master_tg_id)
      .neq('status', 'cancelled')

    if (error) continue

    const groupCounts = {}
    data.forEach((booking) => {
      const slot = booking.time_slot.slice(0, 5)
      const group = booking.capacity_group ?? 'default'
      if (!groupCounts[slot]) groupCounts[slot] = {}
      groupCounts[slot][group] = (groupCounts[slot][group] ?? 0) + 1
    })

    const isToday = dateStr === dates[0]

    for (const slot of allSlots) {
      if (isToday && slot <= currentTime) continue

      const capacityMap = {
        nail: 1,
        top_master: 2,
        master: 1,
        express: 1,
        lash: 1,
        depil: 1,
        permanent: 1,
        podology: 1,
        hair: 1,
        makeup: 1,
      }

      const slotGroups = groupCounts[slot] ?? {}
      const hasAnyFree = Object.entries(capacityMap).some(
        ([group, cap]) => (slotGroups[group] ?? 0) < cap
      )

      if (hasAnyFree) {
        const label = isToday
          ? `Сегодня ${slot}`
          : dateStr === dates[1]
            ? `Завтра ${slot}`
            : `${new Date(dateStr).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'short',
              })} ${slot}`

        freeSlots.push({ label, dateStr, slot })

        if (freeSlots.length >= count) return freeSlots
      }
    }
  }

  return freeSlots
}
