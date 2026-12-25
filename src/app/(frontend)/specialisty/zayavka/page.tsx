import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ApplicationForm } from '@/components/specialists/ApplicationForm'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'

import { submitSpecialistApplication } from './actions'

export const metadata: Metadata = {
  title: 'Хочу в каталог специалистов — Мама рядом',
  description: 'Заявка для доул, консультантов по ГВ, психологов, нянь, специалистов по сну и немедицинскому массажу.',
}

/** «Хочу в каталог» — screens.md 3.28. Открыта без регистрации. */
export default function SpecialistApplicationPage() {
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Назад" className="-mb-2">
        <ButtonLink
          href="/specialisty"
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Каталог специалистов
        </ButtonLink>
      </nav>
      <ScreenTitle
        title="Хочу в каталог"
        lead="Для доул, консультантов по грудному вскармливанию, психологов, нянь, специалистов по сну и немедицинскому массажу в Челябинске и области."
      />
      <Notice tone="info" title="Как попасть в каталог">
        Оставьте заявку — редакция свяжется, попросит показать документы об образовании и вместе с вами заполнит
        карточку. Медицинские услуги (лечебный массаж, психотерапия) в каталоге не размещаем.
      </Notice>
      <ApplicationForm action={submitSpecialistApplication} />
    </div>
  )
}
