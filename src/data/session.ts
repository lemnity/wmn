import { headers } from 'next/headers'
import { cache } from 'react'

import { getPostpartumProgress, getPregnancyProgress, localToday } from '@/lib/pregnancy'
import type { User } from '@/payload-types'

import { getPayloadClient } from './payload'

/**
 * Контракт сессии для экранов (этап 2). Читает cookie Payload (`payload-token`)
 * через payload.auth — значит, работает с любым способом входа, который выдаёт
 * стандартную сессию Payload (код на email, VK ID, вход в /admin).
 *
 * Модуль только для сервера.
 */

export type SessionUser = {
  id: number
  email: string
  name: string | null
  city: string | null
  role: User['role']
  stage: User['stage']
  dueDate: string | null
  birthDate: string | null
  quietMode: boolean
  preferredMaternityId: number | null
  /** Неделя и день текущего этапа; null, если дата не указана. */
  progress: {
    phase: 'pregnancy' | 'postpartum'
    week: number
    day: number
    /** Только для беременности: ПДР прошла — пора бережно спросить о родах. */
    isPastDue: boolean
    /** Только после родов: прошло больше 40 недель. */
    isOver: boolean
  } | null
}

function relId(value: User['preferredMaternity']): number | null {
  if (value == null) return null
  return typeof value === 'object' ? value.id : value
}

export function toSessionUser(user: User, now: Date = new Date()): SessionUser {
  const today = localToday(now)
  let progress: SessionUser['progress'] = null

  if (user.stage === 'postpartum' && user.birthDate) {
    const p = getPostpartumProgress(new Date(user.birthDate), today)
    progress = { phase: 'postpartum', week: p.week, day: p.day, isPastDue: false, isOver: p.isOver }
  } else if (user.stage === 'pregnant' && user.dueDate) {
    const p = getPregnancyProgress(new Date(user.dueDate), today)
    progress = {
      phase: 'pregnancy',
      week: p.week,
      day: p.day,
      isPastDue: p.isPastDue,
      isOver: false,
    }
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name ?? null,
    city: user.city ?? null,
    role: user.role,
    stage: user.stage,
    dueDate: user.dueDate ?? null,
    birthDate: user.birthDate ?? null,
    quietMode: Boolean(user.quietMode),
    preferredMaternityId: relId(user.preferredMaternity),
    progress,
  }
}

/** Текущая пользовательница или null (гость). Кэшируется на время одного запроса. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users') return null
  return toSessionUser(user as User)
})

/** Полный документ пользователя для server actions, которым нужно действовать от её имени. */
export const getSessionDoc = cache(async (): Promise<User | null> => {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users') return null
  return user as User
})
