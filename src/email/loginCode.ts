import { OTP_TTL_MS } from '@/lib/otp'

/**
 * Письмо с кодом входа. Тема и превью видны на экране блокировки, поэтому в них
 * нет слов «беременность», «роды», «роддом» и медицинских подробностей (rules.md 2.6).
 */
export const APP_NAME = 'Мама рядом'

export function loginCodeSubject(code: string): string {
  return `Код для входа: ${code}`
}

export function buildLoginCodeEmail(code: string): { subject: string; text: string; html: string } {
  const minutes = Math.round(OTP_TTL_MS / 60000)
  const subject = loginCodeSubject(code)
  const text = [
    `Ваш код для входа: ${code}`,
    '',
    `Код действует ${minutes} минут. Никому его не сообщайте.`,
    'Если вы не запрашивали код, просто удалите это письмо.',
    '',
    APP_NAME,
  ].join('\n')

  // Простая вёрстка таблицей и инлайн-стилями: так письмо одинаково выглядит в почтовых клиентах.
  const html = `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f2f2f7;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1c1b1f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:12px;">
        <tr><td style="padding:28px 24px 8px;font-size:16px;line-height:24px;">Ваш код для входа:</td></tr>
        <tr><td style="padding:8px 24px 16px;font-size:36px;line-height:44px;font-weight:700;letter-spacing:8px;color:#7d4db5;">${code}</td></tr>
        <tr><td style="padding:0 24px 8px;font-size:15px;line-height:22px;">Код действует ${minutes}&nbsp;минут. Никому его не сообщайте.</td></tr>
        <tr><td style="padding:0 24px 28px;font-size:14px;line-height:20px;color:#5f5b66;">Если вы не запрашивали код, просто удалите это письмо.</td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:13px;color:#5f5b66;">${APP_NAME}</p>
    </td></tr>
  </table>
</body>
</html>`
  return { subject, text, html }
}
