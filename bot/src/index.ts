import 'dotenv/config'
import { Markup, Telegraf } from 'telegraf'

const BOT_TOKEN = process.env.BOT_TOKEN
const TMA_URL = process.env.TMA_URL

if (!BOT_TOKEN) {
  throw new Error('BOT_TOKEN is required')
}

if (!TMA_URL) {
  throw new Error('TMA_URL is required')
}

const bot = new Telegraf(BOT_TOKEN)

bot.start((ctx) => {
  return ctx.reply(
    [
      'Shine Beauty',
      'Онлайн-запись на услуги студии в Telegram.',
      'Выберите услугу и удобное время в мини-приложении.',
    ].join('\n'),
    Markup.inlineKeyboard([
      [Markup.button.webApp('👉 Записаться', TMA_URL)],
    ])
  )
})

bot.launch()

process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))
