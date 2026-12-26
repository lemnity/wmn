import { CalendarX } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export default function EventNotFound() {
  return (
    <div className="pt-8">
      <h1 className="sr-only">Мероприятие не найдено</h1>
      <EmptyState
        icon={<CalendarX strokeWidth={1.75} />}
        title="Такого мероприятия нет"
        description="Возможно, его отменили или в адресе опечатка. Все ближайшие события — в афише."
        action={
          <ButtonLink href="/sobytiya" variant="secondary">
            Открыть афишу
          </ButtonLink>
        }
      />
    </div>
  )
}
