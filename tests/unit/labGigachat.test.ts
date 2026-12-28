import { describe, expect, it, vi } from 'vitest'

import { createGigaChatClient, GigaChatError, readGigaChatEnv } from '@/lib/gigachat/client'

const prompts = { system: 'SYS', user: 'USR' }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('клиент GigaChat (мок fetch)', () => {
  it('без ключа или scope — не настроен', () => {
    expect(readGigaChatEnv({})).toBeNull()
    expect(readGigaChatEnv({ GIGACHAT_AUTH_KEY: 'k' })).toBeNull()
    expect(
      readGigaChatEnv({ GIGACHAT_AUTH_KEY: 'k', GIGACHAT_SCOPE: 'GIGACHAT_API_PERS' }),
    ).toMatchObject({ authKey: 'k', scope: 'GIGACHAT_API_PERS' })
  })

  it('OAuth → загрузка файла → чат с вложением → удаление файла; токен кэшируется', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url)
      calls.push({ url: u, init: init ?? {} })
      if (u.includes('/oauth'))
        return json({ access_token: 'tok', expires_at: Date.now() + 30 * 60_000 })
      if (u.endsWith('/files')) return json({ id: 'file-1' })
      if (u.endsWith('/chat/completions'))
        return json({ choices: [{ message: { content: '[]' } }] })
      if (u.endsWith('/files/file-1/delete')) return json({ id: 'file-1', deleted: true })
      return json({}, 404)
    })
    const client = createGigaChatClient({
      authKey: 'AUTH',
      scope: 'GIGACHAT_API_PERS',
      fetch: fetchMock as typeof fetch,
      apiUrl: 'https://api.test/v1',
      oauthUrl: 'https://oauth.test/api/v2/oauth',
    })

    expect(await client.recognize(Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg', prompts)).toBe(
      '[]',
    )
    await client.recognize(Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg', prompts)

    expect(calls.filter((c) => c.url.includes('/oauth'))).toHaveLength(1)
    const oauth = calls[0]!
    const h = oauth.init.headers as Record<string, string>
    expect(h.Authorization).toBe('Basic AUTH')
    expect(h.RqUID).toMatch(/^[0-9a-f-]{36}$/)
    expect(String(oauth.init.body)).toBe('scope=GIGACHAT_API_PERS')

    const upload = calls[1]!
    expect(upload.url).toBe('https://api.test/v1/files')
    const form = upload.init.body as FormData
    expect(form.get('purpose')).toBe('general')
    expect(form.get('file')).toBeInstanceOf(Blob)

    const chat = calls[2]!
    const body = JSON.parse(String(chat.init.body))
    expect(body.messages[0]).toEqual({ role: 'system', content: 'SYS' })
    expect(body.messages[1]).toEqual({ role: 'user', content: 'USR', attachments: ['file-1'] })
    expect(calls[3]!.url).toBe('https://api.test/v1/files/file-1/delete')
  })

  it('ошибка HTTP — GigaChatError без подробностей ответа', async () => {
    const fetchMock = vi.fn(async () => json({ message: 'secret details' }, 401))
    const client = createGigaChatClient({
      authKey: 'AUTH',
      scope: 's',
      fetch: fetchMock as unknown as typeof fetch,
    })
    const err = await client
      .recognize(Buffer.from([1]), 'image/jpeg', prompts)
      .catch((e: unknown) => e)
    expect(err).toBeInstanceOf(GigaChatError)
    expect(String((err as Error).message)).not.toContain('secret')
  })
})
