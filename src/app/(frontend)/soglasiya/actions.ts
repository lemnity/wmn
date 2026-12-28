'use server'

import { redirect } from 'next/navigation'

import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { CONSENT_VERSION, type ConsentType } from '@/lib/auth/consentVersion'
import { safeNext } from '@/lib/auth/safeNext'

export type ConsentFormState = { error: string | null }

/** Сохраняет согласия. Согласие на ПДн обязательно, на данные о здоровье — по желанию. */
export async function saveConsents(_prev: ConsentFormState, formData: FormData): Promise<ConsentFormState> {
  const user = await getSessionDoc()
  const next = safeNext(formData.get('next'))
  if (!user) redirect(`/login?next=${encodeURIComponent('/soglasiya')}`)

  const wanted: ConsentType[] = []
  if (formData.get('pd') === 'on') wanted.push('pd')
  if (formData.get('health') === 'on') wanted.push('health')

  const payload = await getPayloadClient()
  const { docs: existing } = await payload.find({
    collection: 'consents',
    where: { user: { equals: user.id } },
    depth: 0,
    limit: 10,
    overrideAccess: false,
    user,
  })
  const has = new Set(existing.map((c) => c.type))
  if (!has.has('pd') && !wanted.includes('pd')) {
    return { error: 'Без согласия на обработку персональных данных мы не сможем сохранить ваш профиль.' }
  }

  for (const type of wanted) {
    if (has.has(type)) continue
    // От имени пользовательницы: права проверяет access коллекции, владельца ставит хук setOwner.
    await payload.create({
      collection: 'consents',
      overrideAccess: false,
      user,
      data: { user: user.id, type, version: CONSENT_VERSION },
    })
  }
  redirect(next)
}
