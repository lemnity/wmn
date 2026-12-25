'use client'

import { CalendarCheck, CircleAlert, ListChecks, Mail, PhoneCall } from 'lucide-react'
import { useActionState, useState } from 'react'

import type { BookingSlot } from '@/data/excursions'
import { formatPhoneInput } from '@/lib/phone'

import { formatDateTime } from '../mock'
import { ButtonLink, Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { Input } from '../ui/Input'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { RadioGroup } from '../ui/RadioGroup'

import { seatsLabel } from './seats'
import type { BookingState } from './types'

type Props = {
  action: (prev: BookingState, formData: FormData) => Promise<BookingState>
  maternity: { slug: string; name: string }
  slots: BookingSlot[]
  defaultName: string
  defaultPhone: string
}

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null
  return (
    <p id={id} className="flex items-start gap-1.5 text-caption font-medium text-ink">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      {children}
    </p>
  )
}

/** Экран «Заявка отправлена»: что будет дальше и куда смотреть статус. */
function BookingSent({
  slotAt,
  maternityName,
  maternitySlug,
}: {
  slotAt: string
  maternityName: string
  maternitySlug: string
}) {
  return (
    <div className="flex flex-col gap-6">
      <Notice tone="success" live title="Заявка отправлена">
        {maternityName}, {formatDateTime(slotAt)}. Роддом подтвердит в течение двух рабочих дней, мы
        напишем на email.
      </Notice>
      <ListGroup title="Что будет дальше">
        <ListRow
          icon={<PhoneCall strokeWidth={1.75} />}
          label="Роддом может позвонить"
          description="Чтобы уточнить детали. Роддом видит только ваше имя, телефон и дату."
        />
        <ListRow
          icon={<Mail strokeWidth={1.75} />}
          label="Письмо о подтверждении"
          description="Придёт на email, когда роддом ответит."
        />
        <ListRow
          icon={<ListChecks strokeWidth={1.75} />}
          label="Статус — в «Моих записях»"
          description="Там же можно отменить заявку, пока она новая."
          href="/kabinet/zapisi"
        />
      </ListGroup>
      <div className="flex flex-col gap-2">
        <ButtonLink href="/kabinet/zapisi" size="lg" fullWidth>
          Мои записи
        </ButtonLink>
        <ButtonLink href={`/roddoma/${maternitySlug}`} variant="ghost" fullWidth>
          Вернуться к роддому
        </ButtonLink>
      </div>
    </div>
  )
}

/** Форма записи на экскурсию — screens.md 3.6. */
export function BookingForm({ action, maternity, slots, defaultName, defaultPhone }: Props) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as BookingState)
  const firstFree = slots.find((s) => !s.alreadyBooked)
  const [excursion, setExcursion] = useState(firstFree?.id ?? '')
  const [name, setName] = useState(defaultName)
  const [phone, setPhone] = useState(formatPhoneInput(defaultPhone))
  const [remember, setRemember] = useState(!defaultPhone)
  const [consent, setConsent] = useState(false)

  if (state.status === 'ok') return <BookingSent {...state} />

  const errors = state.status === 'error' ? state.fieldErrors : {}
  const message = state.status === 'error' ? state.message : undefined

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {message ? (
        <Notice tone="info" live icon={<CircleAlert strokeWidth={1.75} />}>
          {message}
        </Notice>
      ) : null}

      <div className="flex flex-col gap-2">
        <RadioGroup
          legend="Дата"
          name="excursion"
          value={excursion}
          onChange={setExcursion}
          options={slots.map((s) => ({
            value: s.id,
            label: <span className="tabular-nums">{formatDateTime(s.startsAt)}</span>,
            description: s.alreadyBooked
              ? 'Вы уже записаны — статус в «Моих записях»'
              : [seatsLabel(s.seatsLeft), s.note].filter(Boolean).join(' · '),
            disabled: s.alreadyBooked,
          }))}
        />
        <FieldError id="excursion-error">{errors.excursion}</FieldError>
      </div>

      <Card className="flex flex-col gap-4">
        <Input
          label="Имя"
          name="name"
          autoComplete="given-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          maxLength={80}
          required
        />
        <Input
          label="Телефон"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 (900) 000-00-00"
          hint="Нужен только роддому, чтобы подтвердить запись"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          error={errors.phone}
          required
        />
        <Checkbox
          name="remember"
          label="Запомнить телефон в профиле"
          description="Чтобы не вводить в следующий раз"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
      </Card>

      <div className="flex flex-col gap-1">
        <Checkbox
          name="consent"
          label="Согласна передать роддому имя и телефон"
          description="Вместе с выбранной датой. Больше роддом ничего о вас не узнает: ни email, ни срок."
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          aria-invalid={errors.consent ? true : undefined}
        />
        <FieldError id="consent-error">{errors.consent}</FieldError>
      </div>

      <div className="sticky bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))] z-20 flex flex-col gap-1 bg-canvas py-3">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={pending}
          loadingLabel="Отправляем…"
          icon={<CalendarCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Отправить заявку
        </Button>
        <p className="text-center text-caption text-ink-muted">{maternity.name}</p>
      </div>
    </form>
  )
}
