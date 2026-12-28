/**
 * Адрес возврата после входа (`?next=`). Принимаем только относительные пути
 * этого же сайта: иначе ссылка «/login?next=https://evil.example» превращала бы
 * наш вход в трамплин для фишинга (open redirect).
 */
export const DEFAULT_NEXT = '/'

const MAX_NEXT_LENGTH = 512

export function safeNext(input: unknown, fallback: string = DEFAULT_NEXT): string {
  if (typeof input !== 'string') return fallback
  const value = input.trim()
  if (!value || value.length > MAX_NEXT_LENGTH) return fallback
  // Только путь от корня: «//host» и «/\host» браузеры понимают как другой домен.
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  // Управляющие символы и обратные слэши: браузеры вырезают \t\n и меняют \ на /.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback
  // Финальная проверка разбором URL: результат обязан остаться на том же «сайте».
  try {
    const base = 'http://local.invalid'
    const url = new URL(value, base)
    if (url.origin !== base) return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
