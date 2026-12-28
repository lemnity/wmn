// @vitest-environment node
// jose (подпись JWT) не принимает Uint8Array из jsdom — как в auth.int.spec.ts.
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// Сеть в тестах не трогаем: настоящий web-push не вызывается (отправитель подменяется ниже).
vi.mock('web-push', () => ({
  sendNotification: vi.fn(async () => ({ statusCode: 201 })),
  WebPushError: class WebPushError extends Error {
    statusCode = 0
  },
}))

import { GET as cronGet, POST as cronPost } from '@/app/api/cron/daily-reminders/route'
import { DELETE as unsubscribe, POST as subscribe } from '@/app/api/push/subscription/route'
import {
  getNotificationSettings,
  runDailyReminders,
  setDailyReminder,
  setEmailFallback,
  type ReminderMailer,
} from '@/data/notifications'
import { setQuietMode } from '@/data/profile'
import { deleteAccount } from '@/lib/auth/deleteAccount'
import type { PushSender } from '@/lib/push/webPush'
import config from '@/payload.config'
import type { User } from '@/payload-types'

// Уведомления на живой БД. Пользовательницы временные, подписки — синтетические.

let payload: Payload
const stamp = Date.now()
const created: number[] = []
const passwords = new Map<number, string>()

// 09:10 по Челябинску (UTC+5) в фиксированный день — у всех тестовых напоминание на 09:00.
const NOW = new Date('2027-03-10T04:10:00Z')
const DAY = '2027-03-10'
const NEXT_DAY = new Date('2027-03-11T04:10:00Z')

const keys = { p256dh: `B${'x'.repeat(86)}`, auth: 'a'.repeat(22) }
const endpointFor = (name: string) => `https://fcm.googleapis.com/fcm/send/test-${stamp}-${name}`

async function makeUser(suffix: string, data: Partial<User> = {}): Promise<User> {
  const password = `pw-${stamp}-${suffix}`
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `notif-${suffix}-${stamp}@example.local`,
      password,
      role: 'user',
      stage: 'pregnant',
      dueDate: '2027-06-01T00:00:00.000Z',
      ...data,
    },
  })
  created.push(user.id)
  passwords.set(user.id, password)
  for (const type of ['pd', 'health'] as const) {
    await payload.create({
      collection: 'consents',
      overrideAccess: true,
      data: { user: user.id, type, version: 'test' },
    })
  }
  return user
}

async function fresh(user: User): Promise<User> {
  return payload.findByID({ collection: 'users', id: user.id, overrideAccess: true })
}

async function authHeaders(user: User): Promise<Headers> {
  const { token } = await payload.login({
    collection: 'users',
    data: { email: user.email, password: passwords.get(user.id)! },
  })
  return new Headers({ Authorization: `JWT ${token}`, 'Content-Type': 'application/json' })
}

function subscribeReq(headers: Headers | undefined, endpoint: string) {
  return subscribe(
    new Request('http://localhost/api/push/subscription', {
      method: 'POST',
      headers: headers ?? { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: { endpoint, keys } }),
    }),
  )
}

function unsubscribeReq(headers: Headers, endpoint: string) {
  return unsubscribe(
    new Request('http://localhost/api/push/subscription', {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ endpoint }),
    }),
  )
}

async function channelsOf(user: User) {
  const { docs } = await payload.find({
    collection: 'notification-channels',
    where: { user: { equals: user.id } },
    overrideAccess: true,
    depth: 0,
  })
  return docs
}

/** Мок-отправитель: запоминает endpoint'ы и отвечает заданным результатом. */
function mockSender(result: (endpoint: string) => 'ok' | 'gone' | 'error' = () => 'ok') {
  const sent: { endpoint: string; body: string; title: string }[] = []
  const sender: PushSender = {
    async send(sub, message) {
      sent.push({ endpoint: sub.endpoint, body: message.body, title: message.title })
      return result(sub.endpoint)
    },
  }
  return { sender, sent, ours: () => sent.filter((s) => s.endpoint.includes(`test-${stamp}`)) }
}

function mockMailer() {
  const mails: { to: string; subject: string }[] = []
  const mailer: ReminderMailer = async (m) => {
    mails.push({ to: m.to, subject: m.subject })
  }
  return { mailer, mails, ours: () => mails.filter((m) => m.to.includes(`-${stamp}@`)) }
}

describe('Уведомления: подписки, напоминания, тихий режим', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    for (const id of created) {
      for (const collection of ['notification-channels', 'consents'] as const) {
        await payload.delete({ collection, where: { user: { equals: id } }, overrideAccess: true })
      }
      await payload.delete({
        collection: 'users',
        where: { id: { equals: id } },
        overrideAccess: true,
      })
    }
  })

  it('подписка: только вошедшая, проверка входных данных, повтор не плодит строки', async () => {
    const anna = await makeUser('anna')
    const headers = await authHeaders(anna)

    expect((await subscribeReq(undefined, endpointFor('anon'))).status).toBe(401)
    const bad = await subscribe(
      new Request('http://localhost/api/push/subscription', {
        method: 'POST',
        headers,
        body: JSON.stringify({ subscription: { endpoint: 'https://evil.example/x', keys } }),
      }),
    )
    expect(bad.status).toBe(400)

    expect((await subscribeReq(headers, endpointFor('anna'))).status).toBe(200)
    expect((await subscribeReq(headers, endpointFor('anna'))).status).toBe(200)
    const rows = await channelsOf(anna)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ kind: 'push', endpoint: endpointFor('anna'), enabled: true })
    expect(rows[0].dailyReminderAt ?? null).toBeNull() // напоминание по умолчанию выключено

    // Чужой запрос с другого сайта
    const cross = await subscribe(
      new Request('http://localhost/api/push/subscription', {
        method: 'POST',
        headers: {
          ...Object.fromEntries(headers),
          origin: 'https://evil.example',
          host: 'localhost',
        },
        body: JSON.stringify({ subscription: { endpoint: endpointFor('x'), keys } }),
      }),
    )
    expect(cross.status).toBe(403)
  })

  it('чужие подписки не видно и не удалить', async () => {
    const owner = await makeUser('owner')
    const stranger = await makeUser('stranger')
    await subscribeReq(await authHeaders(owner), endpointFor('owner'))

    const seen = await payload.find({
      collection: 'notification-channels',
      where: { endpoint: { equals: endpointFor('owner') } },
      overrideAccess: false,
      user: stranger,
    })
    expect(seen.totalDocs).toBe(0)

    const res = await unsubscribeReq(await authHeaders(stranger), endpointFor('owner'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ removed: 0 })
    expect(await channelsOf(owner)).toHaveLength(1)

    // Подменить владельца строки нельзя
    const row = (await channelsOf(owner))[0]
    await expect(
      payload.update({
        collection: 'notification-channels',
        id: row.id,
        data: { lastReminderOn: DAY },
        overrideAccess: false,
        user: stranger,
      }),
    ).rejects.toThrow()

    // Отписка владелицей
    const own = await unsubscribeReq(await authHeaders(owner), endpointFor('owner'))
    expect(await own.json()).toMatchObject({ removed: 1 })
    expect(await channelsOf(owner)).toHaveLength(0)
    expect(
      (
        await unsubscribe(
          new Request('http://localhost/api/push/subscription', { method: 'DELETE' }),
        )
      ).status,
    ).toBe(401)
  })

  it('браузер сменил хозяйку: подписка переходит к той, кто вошла сейчас', async () => {
    const first = await makeUser('first')
    const second = await makeUser('second')
    const endpoint = endpointFor('shared')
    await subscribeReq(await authHeaders(first), endpoint)
    await subscribeReq(await authHeaders(second), endpoint)
    expect(await channelsOf(first)).toHaveLength(0)
    expect(await channelsOf(second)).toHaveLength(1)
  })

  it('напоминание: нужен канал, время из списка; уходит в своё время и не дважды за день', async () => {
    const vera = await makeUser('vera')
    expect(await setDailyReminder(vera, '09:00')).toEqual({ ok: false, error: 'no_channel' })

    await subscribeReq(await authHeaders(vera), endpointFor('vera'))
    expect(await setDailyReminder(vera, '09:30')).toEqual({ ok: false, error: 'bad_time' })
    expect(await setDailyReminder(vera, '09:00')).toEqual({ ok: true })
    expect((await getNotificationSettings(vera)).reminderAt).toBe('09:00')

    // Новое устройство получает то же время
    await subscribeReq(await authHeaders(vera), endpointFor('vera-2'))
    expect((await channelsOf(vera)).map((c) => c.dailyReminderAt)).toEqual(['09:00', '09:00'])

    // Не её время — ничего
    const early = mockSender()
    await runDailyReminders({
      now: new Date('2027-03-10T03:30:00Z'),
      sender: early.sender,
      mailer: mockMailer().mailer,
    })
    expect(early.ours().filter((s) => s.endpoint.includes('vera'))).toHaveLength(0)

    const first = mockSender()
    await runDailyReminders({ now: NOW, sender: first.sender, mailer: mockMailer().mailer })
    const veraSent = first.ours().filter((s) => s.endpoint.includes('vera'))
    expect(veraSent).toHaveLength(2)
    expect(veraSent[0]).toMatchObject({ title: 'Мама рядом', body: 'Задание на сегодня готово' })
    expect((await channelsOf(vera)).every((c) => c.lastReminderOn === DAY)).toBe(true)

    const again = mockSender()
    await runDailyReminders({
      now: new Date('2027-03-10T04:40:00Z'),
      sender: again.sender,
      mailer: mockMailer().mailer,
    })
    expect(again.ours().filter((s) => s.endpoint.includes('vera'))).toHaveLength(0)

    const tomorrow = mockSender()
    await runDailyReminders({ now: NEXT_DAY, sender: tomorrow.sender, mailer: mockMailer().mailer })
    expect(tomorrow.ours().filter((s) => s.endpoint.includes('vera'))).toHaveLength(2)
  })

  it('протухшая подписка (404/410) удаляется, письмо уходит, если push не дошёл', async () => {
    const gala = await makeUser('gala')
    await subscribeReq(await authHeaders(gala), endpointFor('gala'))
    await setEmailFallback(gala, true)
    await setDailyReminder(gala, '09:00')

    const { sender } = mockSender((e) => (e.includes('gala') ? 'gone' : 'ok'))
    const mail = mockMailer()
    await runDailyReminders({ now: NOW, sender, mailer: mail.mailer })

    const rows = await channelsOf(gala)
    expect(rows.map((r) => r.kind)).toEqual(['email'])
    expect(mail.ours().filter((m) => m.to === gala.email)).toEqual([
      { to: gala.email, subject: 'Задание на сегодня готово' },
    ])
  })

  it('push дошёл — письмо не дублируем', async () => {
    const dina = await makeUser('dina')
    await subscribeReq(await authHeaders(dina), endpointFor('dina'))
    await setEmailFallback(dina, true)
    await setDailyReminder(dina, '09:00')
    const mail = mockMailer()
    await runDailyReminders({ now: NOW, sender: mockSender().sender, mailer: mail.mailer })
    expect(mail.ours().filter((m) => m.to === dina.email)).toHaveLength(0)
  })

  it('тихий режим одним нажатием останавливает push и напоминания', async () => {
    const tanya = await makeUser('tanya')
    await subscribeReq(await authHeaders(tanya), endpointFor('tanya'))
    await setEmailFallback(tanya, true)
    await setDailyReminder(tanya, '09:00')

    await setQuietMode(tanya, true)
    expect((await getNotificationSettings(tanya)).reminderAt).toBeNull()

    // Даже если время напоминания каким-то образом осталось — рассыльщик пропускает тихий режим.
    await payload.update({
      collection: 'notification-channels',
      where: { user: { equals: tanya.id } },
      data: { dailyReminderAt: '09:00' },
      overrideAccess: true,
    })
    const push = mockSender()
    const mail = mockMailer()
    await runDailyReminders({ now: NOW, sender: push.sender, mailer: mail.mailer })
    expect(push.ours().filter((s) => s.endpoint.includes('tanya'))).toHaveLength(0)
    expect(mail.ours().filter((m) => m.to === tanya.email)).toHaveLength(0)

    // В тихом режиме не включить ни push, ни напоминание
    const quiet = await fresh(tanya)
    expect((await subscribeReq(await authHeaders(quiet), endpointFor('tanya-2'))).status).toBe(409)
    expect(await setDailyReminder(quiet, '09:00')).toEqual({ ok: false, error: 'quiet' })
  })

  it('удаление аккаунта удаляет подписки', async () => {
    const lena = await makeUser('lena')
    await subscribeReq(await authHeaders(lena), endpointFor('lena'))
    expect(await channelsOf(lena)).toHaveLength(1)
    await deleteAccount(payload, lena.id)
    const left = await payload.find({
      collection: 'notification-channels',
      where: { endpoint: { equals: endpointFor('lena') } },
      overrideAccess: true,
    })
    expect(left.totalDocs).toBe(0)
  })

  it('крон без секрета или с неверным секретом — 401', async () => {
    const prev = process.env.CRON_SECRET
    try {
      delete process.env.CRON_SECRET
      expect(
        (
          await cronPost(
            new Request('http://localhost/api/cron/daily-reminders', { method: 'POST' }),
          )
        ).status,
      ).toBe(401)
      process.env.CRON_SECRET = `cron-${stamp}`
      expect(
        (
          await cronPost(
            new Request('http://localhost/api/cron/daily-reminders', { method: 'POST' }),
          )
        ).status,
      ).toBe(401)
      expect(
        (
          await cronGet(
            new Request('http://localhost/api/cron/daily-reminders', {
              headers: { authorization: 'Bearer wrong' },
            }),
          )
        ).status,
      ).toBe(401)
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET
      else process.env.CRON_SECRET = prev
    }
  })
})
