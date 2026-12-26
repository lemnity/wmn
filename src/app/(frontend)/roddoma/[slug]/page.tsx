import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ButtonLink } from '@/components/ui/Button'
import { MaternityDetail } from '@/components/screens/MaternityDetail'
import { getMaternityBySlug } from '@/data/maternities'
import { getSession } from '@/data/session'
import { getWashingWarningFor } from '@/data/today'

type Props = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const m = await getMaternityBySlug(slug)
  if (!m) return { title: 'Роддом не найден — Мама рядом' }
  const facts = [
    m.address,
    m.washingSoon ? 'санитарные дни' : null,
    m.nextExcursionAt ? 'экскурсии' : null,
    m.hasVideo ? 'видео изнутри' : null,
  ]
    .filter(Boolean)
    .join(', ')
  return {
    title: `${m.name} — Мама рядом`,
    description: `${m.name}, ${m.district}: ${facts}. Телефоны и условия, данные присылает роддом.`,
  }
}

/** Карточка роддома — screens.md 3.4. Несуществующий slug → 404 (not-found.tsx рядом). */
export default async function MaternityPage({ params }: Props) {
  const { slug } = await params
  const maternity = await getMaternityBySlug(slug)
  if (!maternity) notFound()

  // Своя карточка: предупреждение «Мой роддом закроется на санитарные дни» (только беременность, не тихий режим).
  const session = await getSession().catch(() => null)
  const washingWarning =
    session && String(session.preferredMaternityId) === String(maternity.id)
      ? await getWashingWarningFor(session).catch(() => null)
      : null

  return (
    <div data-wide className="flex flex-col">
      <nav aria-label="Назад" className="mb-2">
        <ButtonLink
          href="/roddoma"
          variant="ghost"
          className="-ml-4"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Все роддома
        </ButtonLink>
      </nav>
      <MaternityDetail maternity={maternity} washingWarning={washingWarning} />
    </div>
  )
}
