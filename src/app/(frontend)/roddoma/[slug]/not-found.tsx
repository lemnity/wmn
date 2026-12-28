import { Building2 } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export default function MaternityNotFound() {
  return (
    <div className="pt-8">
      <h1 className="sr-only">Роддом не найден</h1>
      <EmptyState
        icon={<Building2 strokeWidth={1.75} />}
        title="Такого роддома в каталоге нет"
        description="Возможно, ссылка устарела или в адресе опечатка. Все роддома — в каталоге."
        action={
          <ButtonLink href="/roddoma" variant="secondary">
            Открыть каталог
          </ButtonLink>
        }
      />
    </div>
  )
}
