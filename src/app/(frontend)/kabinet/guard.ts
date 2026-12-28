import { redirect } from 'next/navigation'

import { hasHealthConsent } from '@/lib/auth/consents'
import { getSession, getSessionDoc, type SessionUser } from '@/data/session'
import type { User } from '@/payload-types'

/**
 * Защита страниц кабинета: без сессии — на вход с возвратом сюда же (screens.md 2, «без регистрации»).
 * Вызывается в каждой странице: layout не знает текущего пути, а `next` нужен точный.
 */
export async function requireUser(next: string): Promise<{ session: SessionUser; user: User }> {
  const [session, user] = await Promise.all([getSession(), getSessionDoc()])
  if (!session || !user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { session, user }
}

/**
 * Экраны с данными о здоровье (неделя, дневник, ПДР и дата родов) — только с отдельным согласием
 * (rules.md 2.2). Без него — на /soglasiya с возвратом сюда же.
 */
export async function requireHealthConsent(next: string): Promise<{ session: SessionUser; user: User }> {
  const result = await requireUser(next)
  if (!(await hasHealthConsent(result.user.id))) redirect(`/soglasiya?next=${encodeURIComponent(next)}`)
  return result
}
