import { describe, expect, it } from 'vitest'
import { localToday } from '@/lib/pregnancy'

describe('localToday', () => {
  it('в 02:00 по Челябинску возвращает местную дату, хотя в UTC ещё вчера', () => {
    // 2027-03-10 02:00 в Челябинске (UTC+5) = 2027-03-09 21:00 UTC
    const now = new Date('2027-03-09T21:00:00Z')
    expect(localToday(now).toISOString()).toBe('2027-03-10T00:00:00.000Z')
  })

  it('днём совпадает с датой UTC', () => {
    const now = new Date('2027-03-10T09:30:00Z')
    expect(localToday(now).toISOString()).toBe('2027-03-10T00:00:00.000Z')
  })

  it('принимает другой часовой пояс для будущих регионов', () => {
    // 2027-03-10 01:00 в Белгороде (UTC+3) = 2027-03-09 22:00 UTC
    const now = new Date('2027-03-09T22:00:00Z')
    expect(localToday(now, 'Europe/Moscow').toISOString()).toBe('2027-03-10T00:00:00.000Z')
  })
})
