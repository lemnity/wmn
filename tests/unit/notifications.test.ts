import { describe, expect, it } from 'vitest'

import { buildDailyReminderEmail } from '@/email/dailyReminder'
import { isCronAuthorized } from '@/lib/cron'
import {
  DAILY_REMINDER,
  dueReminderTimes,
  hasForbiddenLockscreenWords,
  isGonePushStatus,
  isReminderDue,
  isReminderTime,
  localClock,
  parsePushSubscription,
  REMINDER_TIMES,
  selectReminderRecipients,
  SENDER_NAME,
  TEST_PUSH,
  type ReminderChannel,
  type ReminderUser,
} from '@/lib/notifications'

// Челябинск — UTC+5: 09:00 местного = 04:00 UTC.
const at = (iso: string) => new Date(iso)
const NINE_LOCAL = at('2027-03-10T04:00:00Z')

const ch = (over: Partial<ReminderChannel> & { id: number; userId: number }): ReminderChannel => ({
  kind: 'push',
  enabled: true,
  dailyReminderAt: '09:00',
  lastReminderOn: null,
  ...over,
})
const user = (id: number, over: Partial<ReminderUser> = {}): ReminderUser => ({
  id,
  quietMode: false,
  hasDate: true,
  ...over,
})

describe('localClock и часовой пояс', () => {
  it('переводит UTC во время Челябинска', () => {
    expect(localClock(NINE_LOCAL)).toEqual({ day: '2027-03-10', minutes: 9 * 60 })
  })

  it('после 19:00 UTC в Челябинске уже следующий день', () => {
    expect(localClock(at('2027-03-10T19:30:00Z'))).toEqual({ day: '2027-03-11', minutes: 30 })
  })
})

describe('isReminderDue', () => {
  it('в своё время и в пределах часа — пора', () => {
    expect(isReminderDue('09:00', NINE_LOCAL)).toBe(true)
    expect(isReminderDue('09:00', at('2027-03-10T04:59:00Z'))).toBe(true)
  })

  it('раньше времени и через час — нет', () => {
    expect(isReminderDue('09:00', at('2027-03-10T03:59:00Z'))).toBe(false)
    expect(isReminderDue('09:00', at('2027-03-10T05:00:00Z'))).toBe(false)
  })

  it('09:00 по UTC — это 14:00 в Челябинске, а не 09:00', () => {
    expect(isReminderDue('09:00', at('2027-03-10T09:00:00Z'))).toBe(false)
    expect(isReminderDue('14:00', at('2027-03-10T09:00:00Z'))).toBe(true)
  })

  it('пустое или кривое время — никогда', () => {
    expect(isReminderDue(null, NINE_LOCAL)).toBe(false)
    expect(isReminderDue('9:00', NINE_LOCAL)).toBe(false)
    expect(isReminderDue('25:00', NINE_LOCAL)).toBe(false)
  })

  it('dueReminderTimes отдаёт одно значение из списка', () => {
    expect(dueReminderTimes(at('2027-03-10T04:20:00Z'))).toEqual(['09:00'])
    expect(dueReminderTimes(at('2027-03-10T20:00:00Z'))).toEqual([]) // 01:00 ночи
  })

  it('isReminderTime принимает только время из списка', () => {
    expect(REMINDER_TIMES).toContain('09:00')
    expect(isReminderTime('09:00')).toBe(true)
    expect(isReminderTime('09:30')).toBe(false)
    expect(isReminderTime(9)).toBe(false)
  })
})

describe('selectReminderRecipients', () => {
  it('выбирает тех, у кого сейчас их время, с push и email', () => {
    const channels = [
      ch({ id: 1, userId: 10 }),
      ch({ id: 2, userId: 10, kind: 'email' }),
      ch({ id: 3, userId: 20, dailyReminderAt: '10:00' }),
    ]
    const res = selectReminderRecipients(channels, [user(10), user(20)], NINE_LOCAL)
    expect(res).toHaveLength(1)
    expect(res[0].userId).toBe(10)
    expect(res[0].push.map((c) => c.id)).toEqual([1])
    expect(res[0].email?.id).toBe(2)
  })

  it('не отправляет дважды за день: хоть один канал уже помечен сегодня', () => {
    const channels = [
      ch({ id: 1, userId: 10, lastReminderOn: '2027-03-10' }),
      ch({ id: 2, userId: 10 }),
    ]
    expect(selectReminderRecipients(channels, [user(10)], NINE_LOCAL)).toEqual([])
  })

  it('вчерашняя отметка не мешает', () => {
    const channels = [ch({ id: 1, userId: 10, lastReminderOn: '2027-03-09' })]
    expect(selectReminderRecipients(channels, [user(10)], NINE_LOCAL)).toHaveLength(1)
  })

  it('тихий режим — ничего', () => {
    const channels = [ch({ id: 1, userId: 10 }), ch({ id: 2, userId: 10, kind: 'email' })]
    expect(selectReminderRecipients(channels, [user(10, { quietMode: true })], NINE_LOCAL)).toEqual(
      [],
    )
  })

  it('удалённая (нет пользователя) и без даты этапа — ничего', () => {
    const channels = [ch({ id: 1, userId: 10 }), ch({ id: 2, userId: 30 })]
    expect(selectReminderRecipients(channels, [user(30, { hasDate: false })], NINE_LOCAL)).toEqual(
      [],
    )
  })

  it('выключенный email-канал не используется', () => {
    const channels = [ch({ id: 2, userId: 10, kind: 'email', enabled: false })]
    expect(selectReminderRecipients(channels, [user(10)], NINE_LOCAL)).toEqual([])
  })

  it('VK-каналы пока не рассылаются', () => {
    const channels = [ch({ id: 2, userId: 10, kind: 'vk' })]
    expect(selectReminderRecipients(channels, [user(10)], NINE_LOCAL)).toEqual([])
  })
})

describe('тексты на экране блокировки', () => {
  it('push и тема письма без запрещённых слов, отправитель «Мама рядом»', () => {
    for (const text of [
      DAILY_REMINDER.title,
      DAILY_REMINDER.body,
      DAILY_REMINDER.emailSubject,
      TEST_PUSH.body,
    ]) {
      expect(hasForbiddenLockscreenWords(text)).toBe(false)
    }
    expect(DAILY_REMINDER.title).toBe(SENDER_NAME)
    expect(SENDER_NAME).toBe('Мама рядом')
    expect(DAILY_REMINDER.body).toBe('Задание на сегодня готово')
  })

  it('всё письмо-напоминание без запрещённых слов (начало видно в превью)', () => {
    const mail = buildDailyReminderEmail('https://example.local/')
    expect(hasForbiddenLockscreenWords(mail.subject)).toBe(false)
    expect(hasForbiddenLockscreenWords(mail.text)).toBe(false)
    expect(hasForbiddenLockscreenWords(mail.html)).toBe(false)
    expect(mail.text).toContain('https://example.local/kabinet/uvedomleniya')
  })

  it('проверка ловит запрещённые слова в любом регистре', () => {
    expect(hasForbiddenLockscreenWords('Ваша Беременность')).toBe(true)
    expect(hasForbiddenLockscreenWords('До родов 10 дней')).toBe(true)
    expect(hasForbiddenLockscreenWords('Малыш растёт')).toBe(true)
    expect(hasForbiddenLockscreenWords('Неделя 20')).toBe(true)
  })
})

describe('push-подписки', () => {
  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }

  it('принимает подписку известного push-сервиса', () => {
    const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys }
    expect(parsePushSubscription(sub)).toEqual(sub)
    expect(
      parsePushSubscription({ ...sub, endpoint: 'https://web.push.apple.com/QK1' }),
    ).not.toBeNull()
    expect(
      parsePushSubscription({
        ...sub,
        endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/x',
      }),
    ).not.toBeNull()
  })

  it('отклоняет чужие адреса (SSRF), http и кривые ключи', () => {
    const base = { endpoint: 'https://fcm.googleapis.com/x', keys }
    expect(
      parsePushSubscription({ ...base, endpoint: 'https://evil.example/fcm.googleapis.com' }),
    ).toBeNull()
    expect(
      parsePushSubscription({ ...base, endpoint: 'https://fcm.googleapis.com.evil.example/x' }),
    ).toBeNull()
    expect(parsePushSubscription({ ...base, endpoint: 'http://fcm.googleapis.com/x' })).toBeNull()
    expect(parsePushSubscription({ ...base, endpoint: 'https://127.0.0.1/x' })).toBeNull()
    expect(
      parsePushSubscription({ ...base, keys: { p256dh: 'short', auth: keys.auth } }),
    ).toBeNull()
    expect(
      parsePushSubscription({ ...base, keys: { p256dh: keys.p256dh, auth: 'a b' } }),
    ).toBeNull()
    expect(parsePushSubscription(null)).toBeNull()
    expect(parsePushSubscription({ endpoint: base.endpoint })).toBeNull()
  })

  it('404 и 410 — подписка протухла', () => {
    expect(isGonePushStatus(404)).toBe(true)
    expect(isGonePushStatus(410)).toBe(true)
    expect(isGonePushStatus(500)).toBe(false)
    expect(isGonePushStatus(undefined)).toBe(false)
  })
})

describe('секрет крона', () => {
  const h = (init: Record<string, string>) => new Headers(init)

  it('без секрета в окружении — всегда отказ', () => {
    expect(isCronAuthorized(h({ authorization: 'Bearer ' }), undefined)).toBe(false)
    expect(isCronAuthorized(h({}), '')).toBe(false)
  })

  it('Bearer или x-cron-secret с верным значением', () => {
    expect(isCronAuthorized(h({ authorization: 'Bearer s3cret' }), 's3cret')).toBe(true)
    expect(isCronAuthorized(h({ 'x-cron-secret': 's3cret' }), 's3cret')).toBe(true)
  })

  it('неверный или пустой — отказ', () => {
    expect(isCronAuthorized(h({ authorization: 'Bearer nope' }), 's3cret')).toBe(false)
    expect(isCronAuthorized(h({}), 's3cret')).toBe(false)
  })
})
