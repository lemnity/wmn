/** Общие помощники маршрутов /api/auth/*. */

export function json(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders)
  headers.set('content-type', 'application/json; charset=utf-8')
  // Ответы входа не кэшируются ни браузером, ни прокси.
  headers.set('cache-control', 'no-store')
  return new Response(JSON.stringify(body), { status, headers })
}

/** Относительный Location (RFC 9110 разрешает): не зависит от того, каким хостом нас видит прокси. */
export function redirectTo(path: string, cookies: string[] = [], status = 303): Response {
  const headers = new Headers({ location: path, 'cache-control': 'no-store' })
  for (const c of cookies) headers.append('set-cookie', c)
  return new Response(null, { status, headers })
}

/**
 * Защита POST от подделки запроса с чужого сайта: если браузер прислал Origin,
 * он должен совпадать с хостом запроса. Запросы без Origin (curl, тесты) пропускаем —
 * cookie у них нет, а cookie сессии и так SameSite=Lax.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.includes('application/json')) return null
  try {
    const body: unknown = await request.json()
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}
