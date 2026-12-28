import { escapeHtml, formatSlot, siteUrl, wrapHtml, type EmailMessage } from './excursionShared'

export type StaffNotificationInput = {
  requestId: number | string
  /** Только эти три поля уходят роддому (rules.md 2.4). */
  name: string
  phone: string
  slotAt: string
  maternityName?: string
}

/**
 * Письмо ответственным сотрудникам роддома о новой заявке.
 * Тема нейтральная, в теле — имя, телефон, слот и ссылка в админку; ни email,
 * ни ПДР, ни других данных пользовательницы (rules.md 2.4, 2.6).
 */
export function excursionRequestStaffEmail(input: StaffNotificationInput): EmailMessage {
  const slot = formatSlot(input.slotAt)
  const link = `${siteUrl()}/admin/collections/excursion-requests/${input.requestId}`
  const where = input.maternityName ? ` (${input.maternityName})` : ''
  const subject = `Новая заявка на экскурсию: ${slot}`

  const text = [
    `Новая заявка на экскурсию${where}.`,
    '',
    `Дата: ${slot}`,
    `Имя: ${input.name}`,
    `Телефон: ${input.phone}`,
    '',
    `Подтвердите или отклоните заявку в кабинете роддома: ${link}`,
    'Пользовательница получит письмо, когда вы смените статус.',
  ].join('\n')

  const html = wrapHtml([
    `Новая заявка на экскурсию${escapeHtml(where)}.`,
    `<b>Дата:</b> ${escapeHtml(slot)}<br><b>Имя:</b> ${escapeHtml(input.name)}<br><b>Телефон:</b> ${escapeHtml(input.phone)}`,
    `<a href="${escapeHtml(link)}">Открыть заявку в кабинете роддома</a>`,
    'Пользовательница получит письмо, когда вы смените статус.',
  ])

  return { subject, text, html }
}
