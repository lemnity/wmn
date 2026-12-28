import type { ShellVariant } from '@/components/mock'

/** Минимум полей сессии, от которых зависит вид шапки и навигации. */
export type ShellSessionInput = { quietMode: boolean; stage: 'pregnant' | 'postpartum' } | null

/** Тихий режим важнее этапа: в нём нет недели, заданий и детской символики (rules.md 1.6). */
export function variantForSession(session: ShellSessionInput): ShellVariant {
  if (!session) return 'guest'
  if (session.quietMode) return 'quiet'
  return session.stage === 'postpartum' ? 'postpartum' : 'pregnancy'
}
