import { describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/data/payload', () => ({ getPayloadClient: async () => ({}) }))

import { toSessionUser } from '@/data/session'
import type { User } from '@/payload-types'

const base = {
  id: 1,
  email: 'anna@example.local',
  role: 'user',
  updatedAt: '',
  createdAt: '',
  collection: 'users',
} as const

// 2027-03-10 10:00 по Челябинску
const now = new Date('2027-03-10T05:00:00Z')

describe('toSessionUser', () => {
  it('беременность: неделя по ПДР', () => {
    const s = toSessionUser({ ...base, stage: 'pregnant', dueDate: '2027-06-01T00:00:00.000Z' } as User, now)
    expect(s.progress).toMatchObject({ phase: 'pregnancy', isPastDue: false })
    expect(s.progress?.week).toBe(29)
  })

  it('после родов: неделя по дате родов', () => {
    const s = toSessionUser(
      { ...base, stage: 'postpartum', birthDate: '2027-03-01T00:00:00.000Z', preferredMaternity: 7 } as User,
      now,
    )
    expect(s.progress).toEqual({ phase: 'postpartum', week: 2, day: 3, isPastDue: false, isOver: false })
    expect(s.preferredMaternityId).toBe(7)
  })

  it('нет даты — progress null, quietMode по умолчанию false', () => {
    const s = toSessionUser({ ...base, stage: 'pregnant' } as User, now)
    expect(s.progress).toBeNull()
    expect(s.quietMode).toBe(false)
  })

  it('ПДР прошла — isPastDue', () => {
    const s = toSessionUser({ ...base, stage: 'pregnant', dueDate: '2027-03-01T00:00:00.000Z' } as User, now)
    expect(s.progress?.isPastDue).toBe(true)
  })
})
