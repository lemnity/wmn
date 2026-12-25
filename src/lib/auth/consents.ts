import type { Payload } from 'payload'

import { getPayloadClient } from '@/data/payload'

import type { ConsentType } from './consentVersion'

/**
 * Проверка согласий (152-ФЗ). Без согласия на данные о здоровье нельзя вести «Мою неделю»
 * и дневник: экраны вызывают hasHealthConsent(userId) и показывают переход на /soglasiya.
 * Засчитывается согласие любой версии; при смене текста юрист решает, нужно ли спрашивать заново
 * (тогда здесь достаточно добавить фильтр по CONSENT_VERSION).
 *
 * Модуль только для сервера.
 */
export async function hasConsent(payload: Payload, userId: number, type: ConsentType): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'consents',
    where: { and: [{ user: { equals: userId } }, { type: { equals: type } }] },
    overrideAccess: true,
  })
  return totalDocs > 0
}

export async function hasHealthConsent(userId: number): Promise<boolean> {
  return hasConsent(await getPayloadClient(), userId, 'health')
}

export async function hasPdConsent(userId: number): Promise<boolean> {
  return hasConsent(await getPayloadClient(), userId, 'pd')
}

/** Куда вести после входа: без согласия на ПДн — сначала на /soglasiya, затем туда, куда шла. */
export function afterLoginPath(hasPd: boolean, next: string): string {
  if (hasPd) return next
  return next === '/' ? '/soglasiya' : `/soglasiya?next=${encodeURIComponent(next)}`
}
