import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronLeft,
  MapPin,
  Ticket,
  UsersRound,
  Wallet,
} from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { cancelEventRegistration } from '@/app/(frontend)/kabinet/zapisi/actions'
import { eventPrice, eventWhen, eventWhenLong, seatsText } from '@/components/events/format'
import { RegisterButton } from '@/components/events/RegisterButton'
import { CancelRequestButton } from '@/components/excursion/CancelRequestButton'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { getEventBySlug } from '@/data/events'
import { getSession, getSessionDoc } from '@/data/session'
import { eventTypeLabel } from '@/lib/events'

import { registerForEvent } from './actions'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const e = await getEventBySlug(slug, null)
  if (!e) return { title: 'Мероприятие не найдено — Мама рядом' }
  return {
    title: `${e.title} — Мама рядом`,
    description: `${eventTypeLabel(e.type)}, ${eventWhen(e.startsAt)}. ${e.isOnline ? 'Онлайн' : e.place}. ${eventPrice(e.price)}.`,
  }
}

/**
 * Карточка мероприятия — screens.md 3.13. Открыта всем; запись — только вошедшим (гость уходит
 * на /login и возвращается сюда же). Бесплатное — запись сразу; платное — цена и плашка
 * «скоро откроется» (оплата появится в конце проекта).
 */
export default async function EventPage({ params, searchParams }: Props) {
  const { slug } = await params
  const [session, user, sp] = await Promise.all([getSession(), getSessionDoc(), searchParams])
  if (session?.quietMode) notFound()
  const e = await getEventBySlug(slug, user)
  if (!e) notFound()

  const seats = seatsText(e.seatsLeft)
  const justRegistered = sp.zapis === 'ok' && Boolean(e.myRegistrationId)
  const next = `/sobytiya/${e.slug}`

  return (
    <div className="flex flex-col">
      <HeroHeader className="pb-14">
        <nav aria-label="Назад" className="-ml-3 mb-2">
          <ButtonLink
            href="/sobytiya"
            variant="ghost"
            className="text-on-hero hover:bg-on-hero/10"
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            События
          </ButtonLink>
        </nav>
        <p className="text-body-sm font-medium text-on-hero-muted">
          {eventTypeLabel(e.type)}
          {e.isOnline ? ' · онлайн' : ''}
        </p>
        <h1 className="mt-1 text-title font-bold text-balance">{e.title}</h1>
      </HeroHeader>

      <Curtain>
        {justRegistered ? (
          <Notice tone="success" title="Вы записаны" live>
            Запись — в «Моих записях». Если планы изменятся, отмените её, чтобы место досталось
            другой семье.
          </Notice>
        ) : null}

        <ListGroup aria-label="Коротко">
          <ListRow icon={<CalendarDays strokeWidth={1.75} />} label={eventWhenLong(e.startsAt)} />
          <ListRow
            icon={<MapPin strokeWidth={1.75} />}
            label={e.isOnline ? 'Онлайн' : e.place}
            description={e.isOnline ? 'Ссылку пришлём на email после записи' : undefined}
            href={
              e.isOnline ? undefined : `https://yandex.ru/maps/?text=${encodeURIComponent(e.place)}`
            }
            external
          />
          {e.maternity ? (
            <ListRow
              icon={<Building2 strokeWidth={1.75} />}
              label={e.maternity.name}
              description="Проходит в роддоме"
              href={`/roddoma/${e.maternity.slug}`}
            />
          ) : null}
          <ListRow icon={<Wallet strokeWidth={1.75} />} label={eventPrice(e.price)} />
          {seats ? <ListRow icon={<UsersRound strokeWidth={1.75} />} label={seats} /> : null}
        </ListGroup>

        {e.description ? (
          <section aria-labelledby="about" className="flex flex-col gap-2">
            <h2 id="about" className="px-4 text-body-sm font-semibold text-ink">
              О мероприятии
            </h2>
            <Card className="text-body whitespace-pre-line">{e.description}</Card>
          </section>
        ) : null}

        {e.externalUrl ? (
          <ListGroup aria-label="Ссылки">
            <ListRow
              href={e.externalUrl}
              external
              icon={<ArrowUpRight strokeWidth={1.75} />}
              label="Страница мероприятия"
              description="Откроется на сайте организатора"
            />
          </ListGroup>
        ) : null}

        <RegistrationBlock
          block={e.block}
          loggedIn={Boolean(user)}
          next={next}
          myRegistrationId={e.myRegistrationId}
          action={registerForEvent.bind(null, e.slug)}
        />
      </Curtain>
    </div>
  )
}

function RegistrationBlock({
  block,
  loggedIn,
  next,
  myRegistrationId,
  action,
}: {
  block: NonNullable<Awaited<ReturnType<typeof getEventBySlug>>>['block']
  loggedIn: boolean
  next: string
  myRegistrationId?: string
  action: Parameters<typeof RegisterButton>[0]['action']
}) {
  if (block === 'past') {
    return <Notice title="Мероприятие уже прошло">Ближайшие события — в афише.</Notice>
  }
  if (block === 'already' && myRegistrationId) {
    return (
      <section aria-label="Ваша запись" className="flex flex-col gap-2 rounded-md bg-surface p-4">
        <p className="flex items-center gap-2 text-body font-semibold text-ink">
          <Ticket aria-hidden="true" className="size-5 text-accent" strokeWidth={1.75} />
          Вы записаны
        </p>
        <ButtonLink href="/kabinet/zapisi" variant="ghost" className="-ml-4 self-start">
          Мои записи
        </ButtonLink>
        <CancelRequestButton
          id={myRegistrationId}
          action={cancelEventRegistration}
          labels={{
            start: 'Отменить запись',
            confirm: 'Отменить запись? Место освободится для другой семьи.',
          }}
        />
      </section>
    )
  }
  if (block === 'paid') {
    return (
      <Notice title="Запись на платные мероприятия скоро откроется">
        Цена указана выше. Пока можно записаться на бесплатные события в афише.
      </Notice>
    )
  }
  if (block === 'full') {
    return (
      <Notice title="Мест нет">
        Все места заняты. Посмотрите другие события в афише — их добавляют каждую неделю.
      </Notice>
    )
  }
  if (!loggedIn) {
    return (
      <div className="flex flex-col gap-2">
        <ButtonLink href={`/login?next=${encodeURIComponent(next)}`} size="lg" fullWidth>
          Войти и записаться
        </ButtonLink>
        <p className="px-4 text-center text-caption text-ink-muted">
          Вход по email или VK ID, без пароля.
        </p>
      </div>
    )
  }
  return <RegisterButton action={action} />
}
