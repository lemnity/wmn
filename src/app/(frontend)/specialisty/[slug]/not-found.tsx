import { UsersRound } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export default function SpecialistNotFound() {
  return (
    <div className="pt-8">
      <h1 className="sr-only">Специалист не найден</h1>
      <EmptyState
        icon={<UsersRound strokeWidth={1.75} />}
        title="Такой карточки в каталоге нет"
        description="Возможно, специалист больше не принимает или в адресе опечатка. Все специалисты — в каталоге."
        action={
          <ButtonLink href="/specialisty" variant="secondary">
            Открыть каталог
          </ButtonLink>
        }
      />
    </div>
  )
}
