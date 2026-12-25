import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { addDays, todayLocalDay } from '@/data/dates'
import { toSessionUser } from '@/data/session'
import {
  completionDate,
  getDailyPick,
  getTodayView,
  setTaskDone,
  switchToPostpartum,
} from '@/data/today'
import { dueDateFromWeek, localToday } from '@/lib/pregnancy'
import type { User } from '@/payload-types'

// «Сегодня» на живой БД: нужен засеянный контент (`pnpm seed`): подсказки и задания
// для беременности 24–26 недель и после родов 1–2 недель. Пользователи — свои, временные,
// в профиль как у Анны (25-я неделя) и Марии (10 дней после родов).

let payload: Payload
const stamp = Date.now()
const created: number[] = []
let anna: User
let maria: User
let stranger: User

async function makeUser(suffix: string, data: Partial<User>): Promise<User> {
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `today-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role: 'user',
      stage: 'pregnant',
      ...data,
    },
  })
  created.push(user.id)
  return user
}

const countCompletions = async (userId: number) =>
  (
    await payload.count({
      collection: 'task-completions',
      where: { user: { equals: userId } },
      overrideAccess: true,
    })
  ).totalDocs

describe('«Сегодня»', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const today = localToday()
    anna = await makeUser('anna', {
      stage: 'pregnant',
      dueDate: dueDateFromWeek(25, 1, today).toISOString(),
    })
    maria = await makeUser('maria', {
      stage: 'postpartum',
      birthDate: `${addDays(todayLocalDay(), -10)}T00:00:00.000Z`,
    })
    stranger = await makeUser('stranger', {
      stage: 'pregnant',
      dueDate: dueDateFromWeek(25, 1, today).toISOString(),
    })
  })

  afterAll(async () => {
    for (const id of created) {
      await payload.delete({
        collection: 'task-completions',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({
        collection: 'consents',
        where: { user: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({ collection: 'users', id, overrideAccess: true })
    }
  })

  it('Анна: подсказка и 1–3 задания беременности 25-й недели', async () => {
    const session = toSessionUser(anna)
    expect(session.progress).toMatchObject({
      phase: 'pregnancy',
      week: 25,
      day: 1,
      isPastDue: false,
    })

    const pick = await getDailyPick(anna, session.progress!, false)
    expect(pick.tip).not.toBeNull()
    expect(pick.tasks.length).toBeGreaterThanOrEqual(1)
    expect(pick.tasks.length).toBeLessThanOrEqual(3)

    const tip = await payload.findByID({
      collection: 'daily-tips',
      id: Number(pick.tip!.id),
      overrideAccess: true,
    })
    expect(tip).toMatchObject({ phase: 'pregnancy', week: 25 })
    for (const t of pick.tasks) {
      const doc = await payload.findByID({
        collection: 'daily-tasks',
        id: Number(t.id),
        overrideAccess: true,
      })
      expect(doc).toMatchObject({ phase: 'pregnancy', week: 25 })
      expect(t.done).toBe(false)
    }
  })

  it('Мария: подсказка и задания после родов, 2-я неделя', async () => {
    const session = toSessionUser(maria)
    expect(session.progress).toMatchObject({ phase: 'postpartum', week: 2 })

    const pick = await getDailyPick(maria, session.progress!, false)
    expect(pick.tip).not.toBeNull()
    const tip = await payload.findByID({
      collection: 'daily-tips',
      id: Number(pick.tip!.id),
      overrideAccess: true,
    })
    expect(tip).toMatchObject({ phase: 'postpartum', week: 2 })
    expect(pick.tasks.length).toBeGreaterThan(0)
    for (const t of pick.tasks) {
      const doc = await payload.findByID({
        collection: 'daily-tasks',
        id: Number(t.id),
        overrideAccess: true,
      })
      expect(doc.phase).toBe('postpartum')
    }
  })

  it('тихий режим: ни подсказки, ни заданий', async () => {
    const pick = await getDailyPick(anna, toSessionUser(anna).progress!, true)
    expect(pick).toEqual({ tip: null, tasks: [] })
  })

  it('отметка создаёт ровно одну запись, повтор не дублирует, снятие удаляет', async () => {
    const progress = toSessionUser(anna).progress!
    const { tasks } = await getDailyPick(anna, progress, false)
    const taskId = Number(tasks[0].id)

    await setTaskDone(anna, taskId, true)
    await setTaskDone(anna, taskId, true)
    // Двойной тап одновременно: второй запрос не должен ни упасть, ни создать дубль
    await Promise.all([setTaskDone(anna, taskId, true), setTaskDone(anna, taskId, true)])
    expect(await countCompletions(anna.id)).toBe(1)

    const stored = await payload.find({
      collection: 'task-completions',
      where: { user: { equals: anna.id } },
      overrideAccess: true,
      depth: 0,
    })
    expect(stored.docs[0].date.slice(0, 10)).toBe(completionDate().slice(0, 10))

    const after = await getDailyPick(anna, progress, false)
    expect(after.tasks.find((t) => Number(t.id) === taskId)?.done).toBe(true)

    await setTaskDone(anna, taskId, false)
    expect(await countCompletions(anna.id)).toBe(0)
    await setTaskDone(anna, taskId, true)
  })

  it('чужая пользовательница не видит и не снимает чужие отметки', async () => {
    const progress = toSessionUser(anna).progress!
    const { tasks } = await getDailyPick(anna, progress, false)
    const taskId = Number(tasks[0].id)
    await setTaskDone(anna, taskId, true)

    const visible = await payload.find({
      collection: 'task-completions',
      overrideAccess: false,
      user: stranger,
      depth: 0,
    })
    expect(
      visible.docs.every(
        (d) => d.user === stranger.id || (d.user as { id: number })?.id === stranger.id,
      ),
    ).toBe(true)
    expect(visible.docs.some((d) => d.user === anna.id)).toBe(false)

    const strangerPick = await getDailyPick(stranger, toSessionUser(stranger).progress!, false)
    expect(strangerPick.tasks.find((t) => Number(t.id) === taskId)?.done).toBe(false)

    // Попытка снять отметку той же задачи от своего имени Аннину не трогает
    await setTaskDone(stranger, taskId, false)
    expect(await countCompletions(anna.id)).toBe(1)
  })

  it('без согласия на данные о здоровье неделю и задания не показываем', async () => {
    const view = await getTodayView(toSessionUser(stranger), stranger)
    expect(view.needsHealthConsent).toBe(true)
    expect(view.tasks).toEqual([])

    await payload.create({
      collection: 'consents',
      data: { user: stranger.id, type: 'health', version: 'test' },
      overrideAccess: false,
      user: stranger,
    })
    const withConsent = await getTodayView(toSessionUser(stranger), stranger)
    expect(withConsent.needsHealthConsent).toBe(false)
    expect(withConsent.tasks.length).toBeGreaterThan(0)
  })

  it('«Ребёнок уже родился»: этап меняется на postpartum, неделя считается от даты родов', async () => {
    const birthDay = addDays(todayLocalDay(), -3)
    await switchToPostpartum(anna, birthDay)
    const fresh = await payload.findByID({
      collection: 'users',
      id: anna.id,
      overrideAccess: true,
      depth: 0,
    })
    expect(fresh.stage).toBe('postpartum')
    expect(fresh.birthDate?.slice(0, 10)).toBe(birthDay)
    expect(toSessionUser(fresh).progress).toMatchObject({ phase: 'postpartum', week: 1, day: 4 })

    // Будущую дату отбивает validate коллекции
    await expect(switchToPostpartum(fresh, addDays(todayLocalDay(), 2))).rejects.toThrow()
  })

  it('сменить этап чужой пользовательнице нельзя', async () => {
    await expect(
      payload.update({
        collection: 'users',
        id: maria.id,
        data: { stage: 'pregnant' },
        overrideAccess: false,
        user: stranger,
      }),
    ).rejects.toThrow()
  })
})
