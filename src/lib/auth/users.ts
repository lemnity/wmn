import type { Payload } from 'payload'

import { normalizeEmail } from '@/lib/otp'
import type { User } from '@/payload-types'

import { unusablePassword } from './session'
import { vkPlaceholderEmail, type VkProfile } from './vkId'

/** Поиск и создание пользователей при входе. Только сервер, Local API с overrideAccess. */

async function findByEmail(payload: Payload, email: string): Promise<User | null> {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: normalizeEmail(email) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

async function findByVkId(payload: Payload, vkId: string): Promise<User | null> {
  const { docs } = await payload.find({
    collection: 'users',
    where: { vkId: { equals: vkId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

function isUniqueViolation(err: unknown): boolean {
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err)
  return /unique|already registered|duplicate|ValidationError/i.test(text)
}

export async function findOrCreateUserByEmail(
  payload: Payload,
  rawEmail: string,
): Promise<{ user: User; created: boolean }> {
  const email = normalizeEmail(rawEmail)
  const existing = await findByEmail(payload, email)
  if (existing) return { user: existing, created: false }
  try {
    const user = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { email, password: unusablePassword(), role: 'user', stage: 'pregnant' },
    })
    return { user, created: true }
  } catch (err) {
    // Два входа одновременно: второй упирается в уникальный email — берём созданного первым.
    if (isUniqueViolation(err)) {
      const again = await findByEmail(payload, email)
      if (again) return { user: again, created: false }
    }
    throw err
  }
}

/**
 * Вход через VK ID: сначала по vkId, затем связывание по email (VK отдаёт подтверждённую почту),
 * иначе новая пользовательница. Без email — служебный адрес, настоящий спросим позже (docs/auth.md).
 */
export async function findOrCreateUserByVk(
  payload: Payload,
  profile: VkProfile,
): Promise<{ user: User; created: boolean; linked: boolean }> {
  const byVk = await findByVkId(payload, profile.vkId)
  if (byVk) return { user: byVk, created: false, linked: false }

  if (profile.email) {
    const byEmail = await findByEmail(payload, profile.email)
    if (byEmail) {
      const user = await payload.update({
        collection: 'users',
        id: byEmail.id,
        overrideAccess: true,
        data: { vkId: profile.vkId },
      })
      return { user, created: false, linked: true }
    }
  }

  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: profile.email ?? vkPlaceholderEmail(profile.vkId),
      password: unusablePassword(),
      vkId: profile.vkId,
      name: profile.firstName ?? undefined,
      role: 'user',
      stage: 'pregnant',
    },
  })
  return { user, created: true, linked: false }
}
