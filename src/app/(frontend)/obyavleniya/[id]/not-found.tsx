import { SearchX } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export default function ListingNotFound() {
  return (
    <div className="pt-8">
      <h1 className="sr-only">Объявление не найдено</h1>
      <EmptyState
        icon={<SearchX strokeWidth={1.75} />}
        title="Такого объявления нет"
        description="Возможно, его сняли или срок размещения закончился. Посмотрите другие объявления."
        action={
          <ButtonLink href="/obyavleniya" variant="secondary">
            Открыть доску
          </ButtonLink>
        }
      />
    </div>
  )
}
