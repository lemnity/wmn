'use client'

import { CircleAlert, FileCheck2, PhoneCall, UserCheck } from 'lucide-react'
import { useActionState, useState } from 'react'

import { formatPhoneInput } from '@/lib/phone'
import { APPLICATION_MAX } from '@/lib/specialists/application'
import { SPECIALIZATIONS } from '@/lib/specialists/specializations'

import { Button, ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { Input } from '../ui/Input'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { Textarea } from '../ui/Textarea'
import type { ApplicationState } from './applicationTypes'

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null
  return (
    <p id={id} className="flex items-start gap-1.5 text-caption font-medium text-ink">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      {children}
    </p>
  )
}

function Sent() {
  return (
    <div className="flex flex-col gap-6">
      <Notice tone="success" live title="Заявка отправлена">
        Спасибо. Редакция свяжется с вами в течение недели.
      </Notice>
      <ListGroup title="Что будет дальше">
        <ListRow icon={<PhoneCall strokeWidth={1.75} />} label="Редакция позвонит или напишет" description="По телефону или email из заявки." />
        <ListRow
          icon={<FileCheck2 strokeWidth={1.75} />}
          label="Покажете документы"
          description="Диплом, сертификаты курсов — лично или по видеосвязи. Загружать их никуда не нужно."
        />
        <ListRow icon={<UserCheck strokeWidth={1.75} />} label="Карточка в каталоге" description="Редакция заполнит её вместе с вами и отметит дату проверки." />
      </ListGroup>
      <ButtonLink href="/specialisty" variant="secondary" size="lg" fullWidth>
        Вернуться в каталог
      </ButtonLink>
    </div>
  )
}

/** Форма «Хочу в каталог» — screens.md 3.28. Без загрузки документов: их смотрит редакция лично. */
export function ApplicationForm({
  action,
}: {
  action: (prev: ApplicationState, formData: FormData) => Promise<ApplicationState>
}) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as ApplicationState)
  const initial = state.status === 'error' ? state.values : undefined
  const [phone, setPhone] = useState(initial?.phone ?? '')

  if (state.status === 'ok') return <Sent />

  const errors = state.status === 'error' ? state.fieldErrors : {}
  const message = state.status === 'error' ? state.message : undefined
  const selected = new Set(initial?.specializations ?? [])

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {message ? (
        <Notice tone="info" live icon={<CircleAlert strokeWidth={1.75} />}>
          {message}
        </Notice>
      ) : null}

      <Card className="flex flex-col gap-4">
        <Input
          label="Имя"
          name="name"
          autoComplete="name"
          defaultValue={initial?.name}
          error={errors.name}
          hint="Как вас показать в каталоге"
          maxLength={APPLICATION_MAX.name}
          required
        />
      </Card>

      <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={errors.specializations ? 'spec-error' : undefined}>
        <legend className="mb-2 px-4 text-body-sm font-semibold text-ink">Направления</legend>
        <Card className="flex flex-col py-2">
          {SPECIALIZATIONS.map((s) => (
            <Checkbox
              key={s.value}
              name="specializations"
              value={s.value}
              defaultChecked={selected.has(s.value)}
              label={s.label}
              description={
                s.value === 'massage'
                  ? 'Только немедицинский: лечебный массаж в каталог не берём'
                  : s.value === 'psychologist'
                    ? 'Психологическое консультирование, не психотерапия'
                    : undefined
              }
            />
          ))}
        </Card>
        <FieldError id="spec-error">{errors.specializations}</FieldError>
      </fieldset>

      <Card className="flex flex-col gap-4">
        <Input
          label="Телефон"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 (900) 000-00-00"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          error={errors.phone}
          optional
        />
        <Input
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={initial?.email}
          error={errors.email}
          hint="Достаточно телефона или email"
          optional
        />
      </Card>

      <Card>
        <Textarea
          label="О себе"
          name="about"
          rows={5}
          defaultValue={initial?.about}
          error={errors.about}
          maxLength={APPLICATION_MAX.about}
          hint="Опыт, обучение, районы, онлайн или выезд. Документы прикладывать не нужно."
          optional
        />
      </Card>

      <div className="flex flex-col gap-1">
        <Checkbox
          name="consent"
          defaultChecked={initial?.consent}
          label="Согласна(-ен) на обработку персональных данных для рассмотрения заявки"
          description="Имя и контакты видит только редакция. Если не договоримся, удалим заявку."
        />
        <FieldError id="consent-error">{errors.consent}</FieldError>
      </div>

      <Button type="submit" size="lg" fullWidth loading={pending}>
        Отправить заявку
      </Button>
    </form>
  )
}
