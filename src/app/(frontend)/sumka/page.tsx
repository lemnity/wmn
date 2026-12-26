import type { Metadata } from 'next'

import { BagChecklist } from '@/components/catalog/BagChecklist'
import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { listBagItems } from '@/data/content'

export const metadata: Metadata = {
  title: 'Сумка в роддом: чек-лист — Мама рядом',
  description: 'Документы, вещи для вас и для ребёнка, на выписку. Отметки сохраняются на телефоне.',
}

export const dynamic = 'force-dynamic'

/** «Сумка в роддом» — screens.md 3.10. Список с сервера, отметки — в localStorage. */
export default async function BagPage() {
  const items = await listBagItems()

  return (
    <div data-wide className="flex flex-col gap-8">
      <ScreenTitle
        title="Сумка в роддом"
        lead="Отметки сохраняются на этом телефоне, регистрация не нужна. Список уточните в своём роддоме: там бывают свои правила."
      />
      {items.length ? (
        <BagChecklist items={items} />
      ) : (
        <EmptyState
          title="Список скоро появится"
          description="Редакция собирает его вместе с роддомами."
          action={
            <ButtonLink href="/roddoma" variant="secondary">
              Роддома
            </ButtonLink>
          }
        />
      )}
    </div>
  )
}
