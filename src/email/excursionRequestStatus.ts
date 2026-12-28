import { escapeHtml, formatSlot, siteUrl, wrapHtml, type EmailMessage } from './excursionShared'

export type StatusNotificationInput = {
  status: 'confirmed' | 'rejected'
  slotAt: string
  maternityName?: string
  staffComment?: string | null
}

/**
 * Письмо пользовательнице о смене статуса заявки.
 * В теме нет слов «беременность» и «роды» (rules.md 2.6): тема должна быть безопасной
 * и на экране блокировки, и в общей почте.
 */
export function excursionRequestStatusEmail(input: StatusNotificationInput): EmailMessage {
  const slot = formatSlot(input.slotAt)
  const place = input.maternityName ? `«${input.maternityName}»` : 'роддом'
  const link = `${siteUrl()}/kabinet/zapisi`
  const comment = input.staffComment?.trim()

  if (input.status === 'confirmed') {
    const subject = `Экскурсия ${slot}: запись подтверждена`
    const lines = [
      `Вас ждут на экскурсии: ${place}, ${slot}.`,
      comment ? `Комментарий: ${comment}` : null,
      'Если планы изменятся, позвоните в роддом, чтобы место досталось другой семье.',
    ].filter((l): l is string => Boolean(l))
    return {
      subject,
      text: [...lines, '', `Все записи: ${link}`].join('\n'),
      html: wrapHtml([
        ...lines.map(escapeHtml),
        `<a href="${escapeHtml(link)}">Мои записи</a>`,
      ]),
    }
  }

  const subject = `Экскурсия ${slot}: нужно выбрать другую дату`
  const lines = [
    `К сожалению, ${place} не сможет принять вас на экскурсии ${slot}.`,
    comment ? `Причина: ${comment}` : null,
    'Выберите другую дату в приложении — это займёт минуту.',
  ].filter((l): l is string => Boolean(l))
  return {
    subject,
    text: [...lines, '', `Мои записи: ${link}`].join('\n'),
    html: wrapHtml([...lines.map(escapeHtml), `<a href="${escapeHtml(link)}">Мои записи</a>`]),
  }
}
