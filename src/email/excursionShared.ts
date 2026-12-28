import { formatDayLong, toLocalDateTime, toLocalDay } from '@/data/dates'

/** «14 января, 11:00» по Челябинску — дата слота в письмах. */
export function formatSlot(iso: string): string {
  return `${formatDayLong(toLocalDay(iso))}, ${toLocalDateTime(iso).slice(11, 16)}`
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Адрес сайта без завершающего слеша — для ссылок в письмах. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
}

export type EmailMessage = { subject: string; text: string; html: string }

/** Простой HTML без картинок и трекинга: письмо должно читаться и в текстовом клиенте. */
export function wrapHtml(paragraphs: string[]): string {
  return `<!doctype html><html lang="ru"><body style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f1a24">${paragraphs
    .map((p) => `<p style="margin:0 0 12px">${p}</p>`)
    .join('')}</body></html>`
}
