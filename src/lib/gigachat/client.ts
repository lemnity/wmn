import { randomUUID } from 'node:crypto'

/**
 * Клиент GigaChat API (ПАО Сбербанк) для распознавания бланков анализов.
 * Сверено с developers.sber.ru 26.12.2026 (см. docs/lab.md, «Допущения по GigaChat API»):
 *  - OAuth: POST https://ngw.devices.sberbank.ru:9443/api/v2/oauth, Basic <ключ авторизации>, RqUID, scope;
 *    ответ { access_token, expires_at (мс) }, токен живёт 30 минут;
 *  - файл: POST <api>/files (multipart: file, purpose=general) → { id };
 *  - чат: POST <api>/chat/completions, в сообщении "attachments": [id], одно изображение на сообщение;
 *  - удаление: POST <api>/files/<id>/delete.
 * Сертификат: GigaChat подписан корневым сертификатом Минцифры — на сервере нужен NODE_EXTRA_CA_CERTS.
 *
 * Изолирован за интерфейсом LabOcrProvider: в тестах подменяется моком, позже — другим провайдером.
 */

export interface LabOcrProvider {
  /** Возвращает сырой текст ответа модели; фильтрацию делает src/lib/lab/ocr.ts. */
  recognize(
    image: Buffer,
    mime: 'image/jpeg',
    prompts: { system: string; user: string },
  ): Promise<string>
}

export type GigaChatConfig = {
  authKey: string
  scope: string
  apiUrl?: string
  oauthUrl?: string
  model?: string
  fetch?: typeof fetch
  timeoutMs?: number
}

export const GIGACHAT_DEFAULTS = {
  apiUrl: 'https://api.giga.chat/v1',
  oauthUrl: 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
  model: 'GigaChat-Pro',
}

export class GigaChatError extends Error {
  constructor(
    public step: 'oauth' | 'upload' | 'chat',
    public status: number,
  ) {
    // В сообщение не попадают ни ключ, ни содержимое бланка — только шаг и HTTP-код (rules.md 2.9).
    super(`GigaChat: ошибка на шаге ${step} (HTTP ${status})`)
  }
}

export function readGigaChatEnv(
  env: Record<string, string | undefined> = process.env,
): GigaChatConfig | null {
  const authKey = env.GIGACHAT_AUTH_KEY?.trim()
  const scope = env.GIGACHAT_SCOPE?.trim()
  if (!authKey || !scope) return null
  return {
    authKey,
    scope,
    apiUrl: env.GIGACHAT_API_URL?.trim() || undefined,
    model: env.GIGACHAT_MODEL?.trim() || undefined,
  }
}

export function createGigaChatClient(config: GigaChatConfig): LabOcrProvider {
  const doFetch = config.fetch ?? fetch
  const apiUrl = (config.apiUrl ?? GIGACHAT_DEFAULTS.apiUrl).replace(/\/$/, '')
  const oauthUrl = config.oauthUrl ?? GIGACHAT_DEFAULTS.oauthUrl
  const model = config.model ?? GIGACHAT_DEFAULTS.model
  const timeoutMs = config.timeoutMs ?? 60_000
  let token: { value: string; expiresAt: number } | null = null

  const signal = () => AbortSignal.timeout(timeoutMs)

  async function getToken(): Promise<string> {
    // Запас в минуту, чтобы токен не истёк посреди запроса.
    if (token && token.expiresAt - 60_000 > Date.now()) return token.value
    const res = await doFetch(oauthUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${config.authKey}`,
        RqUID: randomUUID(),
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({ scope: config.scope }).toString(),
      signal: signal(),
    })
    if (!res.ok) throw new GigaChatError('oauth', res.status)
    const data = (await res.json()) as { access_token?: unknown; expires_at?: unknown }
    if (typeof data.access_token !== 'string') throw new GigaChatError('oauth', res.status)
    const expiresAt =
      typeof data.expires_at === 'number' ? data.expires_at : Date.now() + 25 * 60_000
    token = { value: data.access_token, expiresAt }
    return token.value
  }

  async function upload(image: Buffer, mime: string, bearer: string): Promise<string> {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(image)], { type: mime }), 'blank.jpg')
    form.append('purpose', 'general')
    const res = await doFetch(`${apiUrl}/files`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bearer}`, Accept: 'application/json' },
      body: form,
      signal: signal(),
    })
    if (!res.ok) throw new GigaChatError('upload', res.status)
    const data = (await res.json()) as { id?: unknown }
    if (typeof data.id !== 'string') throw new GigaChatError('upload', res.status)
    return data.id
  }

  async function remove(fileId: string, bearer: string): Promise<void> {
    // Файл не нужен после ответа: удаляем сразу. Ошибку не пробрасываем — ответ уже получен.
    try {
      await doFetch(`${apiUrl}/files/${encodeURIComponent(fileId)}/delete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearer}`, Accept: 'application/json' },
        signal: signal(),
      })
    } catch {
      // ignore
    }
  }

  return {
    async recognize(image, mime, prompts) {
      const bearer = await getToken()
      const fileId = await upload(image, mime, bearer)
      try {
        const res = await doFetch(`${apiUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${bearer}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            model,
            temperature: 0,
            messages: [
              { role: 'system', content: prompts.system },
              { role: 'user', content: prompts.user, attachments: [fileId] },
            ],
          }),
          signal: signal(),
        })
        if (!res.ok) throw new GigaChatError('chat', res.status)
        const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] }
        const content = data.choices?.[0]?.message?.content
        return typeof content === 'string' ? content : ''
      } finally {
        await remove(fileId, bearer)
      }
    },
  }
}

// ——— Текущий провайдер (с подменой в тестах) ———

let override: LabOcrProvider | null | undefined
let cached: LabOcrProvider | null | undefined

/** Провайдер из окружения или null, если GIGACHAT_AUTH_KEY / GIGACHAT_SCOPE не заданы. */
export function getLabOcrProvider(): LabOcrProvider | null {
  if (override !== undefined) return override
  if (cached === undefined) {
    const cfg = readGigaChatEnv()
    cached = cfg ? createGigaChatClient(cfg) : null
  }
  return cached
}

export function isLabOcrAvailable(): boolean {
  return getLabOcrProvider() !== null
}

/** Только для тестов: подставить мок (null — «не настроено»), undefined — вернуть окружение. */
export function setLabOcrProviderForTests(provider: LabOcrProvider | null | undefined): void {
  override = provider
}
