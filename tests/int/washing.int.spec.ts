import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { addDays, todayLocalDay } from '@/data/dates'
import { getWashingWarningFor } from '@/data/today'
import config from '@/payload.config'

// «Мой роддом закроется на санитарные дни» на живой БД: нужны засеянные роддома (`pnpm seed`).
// Мойка создаётся временно и удаляется после теста.

let payload: Payload
let maternityId: number
const periodIds: number[] = []
const due = addDays(todayLocalDay(), 60)
const session = (over: Partial<Parameters<typeof getWashingWarningFor>[0]> = {}) => ({
  stage: 'pregnant' as const,
  quietMode: false,
  dueDate: `${due}T00:00:00.000Z`,
  preferredMaternityId: maternityId,
  ...over,
})

describe('Мойка своего роддома', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const { docs } = await payload.find({
      collection: 'maternities',
      limit: 1,
      depth: 0,
      sort: 'name',
    })
    if (!docs[0]) throw new Error('Нет роддомов: запустите pnpm seed')
    maternityId = docs[0].id
    const period = await payload.create({
      collection: 'washing-periods',
      overrideAccess: true,
      data: {
        maternity: maternityId,
        startsAt: `${addDays(due, -3)}T00:00:00.000Z`,
        endsAt: `${addDays(due, 3)}T00:00:00.000Z`,
      },
    })
    periodIds.push(period.id)
  })

  afterAll(async () => {
    for (const id of periodIds) {
      await payload.delete({ collection: 'washing-periods', id, overrideAccess: true })
    }
  })

  it('предупреждение с 2–3 альтернативами без своего роддома', async () => {
    const warning = await getWashingWarningFor(session())
    expect(warning).not.toBeNull()
    expect(warning!.maternity.id).toBe(String(maternityId))
    expect(warning!.periods.some((p) => p.startsAt === addDays(due, -3))).toBe(true)
    expect(warning!.alternatives.length).toBeLessThanOrEqual(3)
    expect(warning!.alternatives.map((a) => a.id)).not.toContain(String(maternityId))
    for (const a of warning!.alternatives) expect(a.slug).toBeTruthy()
  })

  it('не показываем после родов, в тихом режиме и без роддома или ПДР', async () => {
    expect(await getWashingWarningFor(session({ stage: 'postpartum' }))).toBeNull()
    expect(await getWashingWarningFor(session({ quietMode: true }))).toBeNull()
    expect(await getWashingWarningFor(session({ preferredMaternityId: null }))).toBeNull()
    expect(await getWashingWarningFor(session({ dueDate: null }))).toBeNull()
  })

  it('ПДР далеко от мойки — предупреждения нет', async () => {
    const far = addDays(due, 60)
    expect(await getWashingWarningFor(session({ dueDate: `${far}T00:00:00.000Z` }))).toBeNull()
  })
})
