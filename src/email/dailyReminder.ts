import { DAILY_REMINDER, SENDER_NAME } from '@/lib/notifications'

/**
 * Письмо-напоминание о задании дня — запасной канал, если push не дошёл или не включён.
 * Тема и начало письма видны на экране блокировки: в них нет слов «беременность», «роды», «малыш»
 * и медицинских подробностей (rules.md 2.6). Отправитель — «Мама рядом» (payload.config.ts).
 */
export function buildDailyReminderEmail(siteUrl: string): {
  subject: string
  text: string
  html: string
} {
  const base = siteUrl.replace(/\/+$/, '')
  const openUrl = `${base}/`
  const settingsUrl = `${base}/kabinet/uvedomleniya`
  const subject = DAILY_REMINDER.emailSubject
  const text = [
    'Задание на сегодня готово. Займёт несколько минут.',
    '',
    `Открыть: ${openUrl}`,
    '',
    `Изменить время или отключить письма: ${settingsUrl}`,
    '',
    SENDER_NAME,
  ].join('\n')

  const html = `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f2f2f7;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1c1b1f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:12px;">
        <tr><td style="padding:28px 24px 8px;font-size:18px;line-height:26px;font-weight:600;">Задание на сегодня готово</td></tr>
        <tr><td style="padding:0 24px 20px;font-size:15px;line-height:22px;">Займёт несколько минут.</td></tr>
        <tr><td style="padding:0 24px 28px;"><a href="${openUrl}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#745a98;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;">Открыть</a></td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:13px;line-height:18px;color:#5f5b66;">Изменить время или отключить письма — <a href="${settingsUrl}" style="color:#5f5b66;">в настройках уведомлений</a>.</p>
      <p style="margin:8px 0 0;font-size:13px;color:#5f5b66;">${SENDER_NAME}</p>
    </td></tr>
  </table>
</body>
</html>`
  return { subject, text, html }
}
