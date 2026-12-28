'use client'

import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ListChecks,
  PhoneCall,
} from 'lucide-react'
import { useActionState, useMemo, useState } from 'react'

import { formatDayLong, todayLocalDay } from '@/data/dates'
import { formatPhoneInput } from '@/lib/phone'
import {
  buildWeek,
  dayAriaLabel,
  formatWeekLabel,
  initialSelection,
  shiftWeek,
  weekBounds,
  type DaySlot,
  type ScheduleDay,
  type SlotInput,
} from '@/lib/specialists/schedule'
import { FORMATS } from '@/lib/specialists/specializations'

import { Button, ButtonLink } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { cn } from '../ui/cn'
import { Input } from '../ui/Input'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { SectionTitle } from '../ui/SectionTitle'
import { Textarea } from '../ui/Textarea'

import type { SpecialistBookingState } from './bookingTypes'

type Props = {
  slug: string
  specialistName: string
  slots: SlotInput[]
  /** Серверное «сейчас» (ISO): клиент считает прошедшее время от него, без расхождения гидратации. */
  nowIso: string
  /** Показывать формат у окна — если у специалиста их несколько. */
  showFormat: boolean
  /** null — гостья: кнопка ведёт на вход. */
  viewer: { defaultName: string; defaultPhone: string } | null
  action: (prev: SpecialistBookingState, formData: FormData) => Promise<SpecialistBookingState>
}

const formatWord = (v: string) => FORMATS.find((f) => f.value === v)?.short ?? v

function FieldError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <p className="flex items-start gap-1.5 text-caption font-medium text-ink">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      {children}
    </p>
  )
}

/** Первый день недели со свободным временем, иначе первый непрошедший. */
function pickDay(week: ScheduleDay[]): string {
  return (week.find((d) => d.available) ?? week.find((d) => !d.isPast) ?? week[0]).day
}

/**
 * Онлайн-запись на карточке специалиста (screens.md 3.27, «Записаться»): неделя, день, время,
 * подтверждение с телефоном. День без свободного времени и занятое время неактивны.
 * Оплаты нет — только вход. Движение только в ответ на действие (бегунок дня, появление времени).
 */
export function BookingCalendar({
  slug,
  specialistName,
  slots,
  nowIso,
  showFormat,
  viewer,
  action,
}: Props) {
  const now = useMemo(() => new Date(nowIso), [nowIso])
  const today = todayLocalDay(now)
  const bounds = useMemo(() => weekBounds(slots, now), [slots, now])
  const [initial] = useState(() => initialSelection(slots, now))
  const [weekStart, setWeekStart] = useState(initial.weekStart)
  const [day, setDay] = useState(initial.day)
  const [slotId, setSlotId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [name, setName] = useState(viewer?.defaultName ?? '')
  const [phone, setPhone] = useState(formatPhoneInput(viewer?.defaultPhone ?? ''))
  const [comment, setComment] = useState('')
  const [remember, setRemember] = useState(!viewer?.defaultPhone)
  const [consent, setConsent] = useState(false)

  const [state, formAction, pending] = useActionState(
    async (prev: SpecialistBookingState, formData: FormData) => {
      const result = await action(prev, formData)
      // Время заняли: вернуть к выбору. Слоты уже обновил revalidatePath на сервере.
      if (result.status === 'error' && result.conflict) {
        setConfirming(false)
        setSlotId(null)
      }
      return result
    },
    { status: 'idle' } as SpecialistBookingState,
  )

  const week = useMemo(() => buildWeek(slots, weekStart, now), [slots, weekStart, now])
  const selectedDay = week.find((d) => d.day === day && d.available) ?? null
  // Выбор действителен, только пока окно свободно (после обновления слотов оно могло стать занятым).
  const selectedSlot: DaySlot | null =
    selectedDay?.slots.find((s) => s.id === slotId && s.state === 'free') ?? null
  const selectedIndex = selectedDay ? week.indexOf(selectedDay) : -1
  const hasFreeAnywhere =
    initial.hasAny ||
    slots.some((s) => !s.taken && !s.mine && Date.parse(s.startsAt) > now.getTime())

  const prevWeek = shiftWeek(weekStart, -1, bounds)
  const nextWeek = shiftWeek(weekStart, 1, bounds)
  const goWeek = (target: string | null) => {
    if (!target) return
    setWeekStart(target)
    setDay(pickDay(buildWeek(slots, target, now)))
    setSlotId(null)
  }

  const choice = selectedSlot ? `${formatDayLong(day, today)} в ${selectedSlot.time}` : null
  const loginHref = `/login?next=${encodeURIComponent(`/specialisty/${slug}#zapis`)}`

  if (state.status === 'ok') {
    return (
      <div className="flex flex-col gap-4">
        <SectionTitle id="zapis-title">Записаться</SectionTitle>
        <Notice tone="success" live title="Заявка отправлена">
          {state.specialistName}, {formatDayLong(state.slotAt.slice(0, 10), today)} в{' '}
          {state.slotAt.slice(11, 16)}. Специалист свяжется для подтверждения.
        </Notice>
        <ListGroup>
          <ListRow
            icon={<PhoneCall strokeWidth={1.75} />}
            label="Специалист позвонит"
            description="Он видит только ваше имя, телефон, время и комментарий."
          />
          <ListRow
            icon={<ListChecks strokeWidth={1.75} />}
            label="Мои записи"
            description="Статус и отмена записи."
            href="/kabinet/zapisi"
          />
        </ListGroup>
      </div>
    )
  }

  const errors = state.status === 'error' ? state.fieldErrors : {}
  const message = state.status === 'error' ? state.message : undefined

  if (confirming && selectedSlot && viewer) {
    return (
      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <SectionTitle
          id="zapis-title"
          description={`${specialistName}, ${choice}${showFormat ? `, ${formatWord(selectedSlot.format)}` : ''}`}
        >
          Подтвердите запись
        </SectionTitle>
        {message ? (
          <Notice tone="info" live icon={<CircleAlert strokeWidth={1.75} />}>
            {message}
          </Notice>
        ) : null}
        <input type="hidden" name="slot" value={selectedSlot.id} />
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
          hint="Нужен специалисту, чтобы подтвердить время"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          error={errors.phone}
          required
        />
        <Textarea
          label="Комментарий"
          name="comment"
          optional
          rows={3}
          maxLength={500}
          hint="С чем хотите обратиться. Без медицинских подробностей."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          error={errors.comment}
        />
        <Checkbox
          name="remember"
          label="Запомнить телефон в профиле"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        <div className="flex flex-col gap-1">
          <Checkbox
            name="consent"
            label="Согласна передать специалисту имя и телефон"
            description="Вместе со временем и комментарием. Email и другие данные специалист не увидит."
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
          />
          <FieldError>{errors.consent}</FieldError>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={pending}
            loadingLabel="Отправляем…"
            icon={<CalendarCheck aria-hidden="true" strokeWidth={1.75} />}
          >
            Отправить заявку
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setConfirming(false)} disabled={pending}>
            Выбрать другое время
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle id="zapis-title">Записаться</SectionTitle>
      <div className="-my-1 flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-body-sm font-medium text-ink tabular-nums">
          {formatWeekLabel(weekStart)}
        </p>
        <div className="-mr-2 flex items-center">
          <WeekArrow dir={-1} disabled={!prevWeek} onClick={() => goWeek(prevWeek)} />
          <WeekArrow dir={1} disabled={!nextWeek} onClick={() => goWeek(nextWeek)} />
        </div>
      </div>

      {message ? (
        <Notice tone="info" live icon={<CircleAlert strokeWidth={1.75} />}>
          {message}
        </Notice>
      ) : null}

      {/* Полоса дней: бегунок едет к выбранному дню (motion-safe). */}
      <div
        role="group"
        aria-label={`Дни недели, ${formatWeekLabel(weekStart)}`}
        className="relative grid grid-cols-7 rounded-lg bg-surface p-1"
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/7)] rounded-md bg-accent',
            'motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-soft-out',
            selectedIndex < 0 && 'opacity-0',
          )}
          style={{ translate: `${Math.max(0, selectedIndex) * 100}% 0` }}
        />
        {week.map((d) => {
          const selected = d.day === selectedDay?.day
          // Зачёркиваем только занятый день; день, где время просто прошло, — лишь приглушён.
          const fullyTaken =
            !d.available && d.slots.some((x) => x.state === 'taken' || x.state === 'mine')
          return (
            <button
              key={d.day}
              type="button"
              disabled={!d.available}
              aria-pressed={selected}
              aria-label={dayAriaLabel(d, today)}
              onClick={() => {
                setDay(d.day)
                setSlotId(null)
              }}
              className={cn(
                'relative z-10 flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-md',
                'transition-colors duration-200 ease-calm disabled:cursor-not-allowed',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                selected
                  ? 'text-on-accent'
                  : d.available
                    ? 'text-ink hover:bg-accent-soft'
                    : 'text-ink-muted opacity-55',
                d.isToday && !selected && 'ring-1 ring-accent ring-inset',
              )}
            >
              <span className="text-caption">{d.weekday}</span>
              <span
                className={cn(
                  'text-body font-semibold tabular-nums',
                  fullyTaken && 'line-through decoration-1',
                )}
              >
                {d.dayOfMonth}
              </span>
            </button>
          )
        })}
      </div>

      {/* Время выбранного дня: появляется мягко при смене дня. */}
      <div
        key={`${weekStart}-${selectedDay?.day ?? 'none'}`}
        className="flex flex-col gap-3 motion-safe:animate-fade-in"
      >
        {selectedDay ? (
          <>
            <p className="text-body-sm text-ink-muted">
              {selectedDay.isToday ? 'Сегодня' : formatDayLong(selectedDay.day, today)}, свободно{' '}
              {selectedDay.freeCount}
            </p>
            <div
              role="radiogroup"
              aria-label={`Время, ${formatDayLong(selectedDay.day, today)}`}
              className="grid grid-cols-3 gap-2 min-[400px]:grid-cols-4"
            >
              {selectedDay.slots.map((s) => (
                <TimeChip
                  key={s.id}
                  slot={s}
                  showFormat={showFormat}
                  selected={s.id === selectedSlot?.id}
                  onSelect={() => setSlotId(s.id)}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="text-body-sm text-ink-muted">
            {hasFreeAnywhere
              ? 'На этой неделе свободного времени нет. Посмотрите следующую.'
              : 'Свободного времени пока нет. Можно связаться со специалистом напрямую.'}
          </p>
        )}
      </div>

      {viewer ? (
        <Button
          size="lg"
          fullWidth
          disabled={!selectedSlot}
          onClick={() => setConfirming(true)}
          className="py-2 text-center leading-snug text-balance"
          icon={<CalendarCheck aria-hidden="true" strokeWidth={1.75} />}
        >
          {choice ? `Записаться на ${choice}` : 'Выберите время'}
        </Button>
      ) : selectedSlot ? (
        <div className="flex flex-col gap-1">
          <ButtonLink
            href={loginHref}
            size="lg"
            fullWidth
            className="py-2 text-center leading-snug text-balance"
            icon={<CalendarCheck aria-hidden="true" strokeWidth={1.75} />}
          >
            Записаться на {choice}
          </ButtonLink>
          <p className="text-center text-caption text-ink-muted">
            Нужен вход по коду на email. Оплата не нужна.
          </p>
        </div>
      ) : (
        <Button
          size="lg"
          fullWidth
          disabled
          icon={<CalendarCheck aria-hidden="true" strokeWidth={1.75} />}
        >
          Выберите время
        </Button>
      )}
    </div>
  )
}

function WeekArrow({
  dir,
  disabled,
  onClick,
}: {
  dir: -1 | 1
  disabled: boolean
  onClick: () => void
}) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? 'Предыдущая неделя' : 'Следующая неделя'}
      className={cn(
        'inline-flex size-tap items-center justify-center rounded-pill text-accent',
        'transition-colors duration-200 ease-calm hover:bg-accent-soft',
        'disabled:cursor-not-allowed disabled:text-ink-muted disabled:opacity-40 disabled:hover:bg-transparent',
      )}
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
    </button>
  )
}

function TimeChip({
  slot,
  selected,
  showFormat,
  onSelect,
}: {
  slot: DaySlot
  selected: boolean
  showFormat: boolean
  onSelect: () => void
}) {
  const free = slot.state === 'free'
  const note =
    slot.state === 'mine'
      ? 'ваша запись'
      : slot.state === 'past'
        ? 'прошло'
        : slot.state === 'taken'
          ? 'занято'
          : null
  const format = showFormat ? formatWord(slot.format) : null
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={!free}
      onClick={onSelect}
      aria-label={[slot.time, format, note].filter(Boolean).join(', ')}
      className={cn(
        'inline-flex min-h-tap min-w-0 flex-col items-center justify-center rounded-md border px-2 py-1.5 leading-tight',
        'transition-colors duration-200 ease-calm disabled:cursor-not-allowed',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        selected
          ? 'border-accent bg-accent text-on-accent'
          : free
            ? 'border-line-strong bg-surface text-ink hover:border-accent/40 hover:bg-accent-soft'
            : slot.state === 'mine'
              ? 'border-accent/45 bg-accent-soft text-accent-ink'
              : 'border-transparent bg-surface-sunken text-ink-muted opacity-70',
      )}
    >
      <span
        className={cn(
          'text-body-sm font-semibold tabular-nums',
          (slot.state === 'taken' || slot.state === 'past') && 'line-through decoration-1',
        )}
      >
        {slot.time}
      </span>
      {format || slot.state === 'mine' ? (
        <span
          className={cn(
            'text-caption',
            selected
              ? 'text-on-accent'
              : slot.state === 'mine'
                ? 'text-accent-ink'
                : 'text-ink-muted',
          )}
        >
          {slot.state === 'mine' ? 'вы записаны' : format}
        </span>
      ) : null}
    </button>
  )
}
