import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ListingForm } from '@/components/listings/ListingForm'
import { ButtonLink } from '@/components/ui/Button'
import { countActiveSell } from '@/data/listingCreate'
import { getSessionDoc } from '@/data/session'

export const metadata: Metadata = { title: 'Разместить объявление — Мама рядом' }
export const dynamic = 'force-dynamic'

/** Создание объявления — screens.md 3.14. Только вошедшая; гость — на вход. Тихий режим — на главную. */
export default async function NewListingPage() {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/obyavleniya/new')}`)
  if (user.quietMode) redirect('/')
  const activeSell = await countActiveSell(user)

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Назад" className="-ml-3">
        <ButtonLink
          href="/obyavleniya"
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Доска объявлений
        </ButtonLink>
      </nav>
      <ScreenTitle
        title="Новое объявление"
        lead="Отдайте то, что уже не нужно, или найдите то, что пригодится. Расчёты — напрямую между людьми."
      />
      <ListingForm activeSell={activeSell} />
    </div>
  )
}
