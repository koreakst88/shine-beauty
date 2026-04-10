import { MASTER } from '../config/shine.config'
import { formatPrice, getServiceDuration } from './serviceUtils'

const BOT_TOKEN = import.meta.env.VITE_BOT_TOKEN
const MASTER_TG_ID = MASTER.master_tg_id

export async function notifyMaster({
  service,
  date,
  time,
  clientName,
  total,
  currency,
  level,
  duration,
}) {
  if (!BOT_TOKEN || !MASTER_TG_ID || BOT_TOKEN === 'REPLACE_WITH_BOT_TOKEN' || MASTER_TG_ID === 'REPLACE_WITH_MASTER_TG_ID') {
    console.warn('Notify: BOT_TOKEN или MASTER_TG_ID не заданы')
    return
  }

  const text = [
    '✨ *Новая запись — Shine Beauty*',
    '',
    `👤 Клиент: ${clientName}`,
    `💅 Услуга: ${service.name}`,
    level ? `⭐ Уровень: ${level}` : null,
    `📅 Дата: ${new Date(date).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    `🕐 Время: ${time}`,
    `⏱ Длительность: ${duration ?? getServiceDuration(service)} мин`,
    `💰 Стоимость: ${formatPrice(total, currency)}`,
  ].filter(Boolean).join('\n')

  try {
    await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: MASTER_TG_ID,
          text,
          parse_mode: 'Markdown',
        }),
      }
    )
  } catch (e) {
    console.error('Notify error:', e)
  }
}
