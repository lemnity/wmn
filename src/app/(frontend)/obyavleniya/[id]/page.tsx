import {
  CalendarClock,
  ChevronLeft,
  LayoutGrid,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CarSeatNotice } from '@/components/listings/CarSeatNotice'
import { ListingTypeTag } from '@/components/listings/ListingParts'
import { ListingPhotos } from '@/components/listings/ListingPhotos'
import { ReportButton } from '@/components/listings/ReportButton'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { formatDayLong, toLocalDay } from '@/data/dates'
import { getListingForViewer, type ListingContactView } from '@/data/listings'
import { getSession, getSessionDoc } from '@/data/session'
import {
  LISTING_CATEGORIES,
  LISTING_STATUS_LABELS,
  listingPrice,
  listingTypeLabel,
  relativeAge,
} from '@/lib/listings/options'
import { telHref, normalizeVk } from '@/lib/specialists/contacts'

import { reportListing } from '../actions'

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const l = await getListingForViewer(id, null)
  if (!l) return { title: 'Объявление не найдено — Мама рядом' }
  return {
    title: `${l.title} — Доска объявлений — Мама рядом`,
    description: `${listingTypeLabel(l.type)} · ${l.district}${listingPrice(l.type, l.price) ? ` · ${listingPrice(l.type, l.price)}` : ''}`,
  }
}

/**
 * Карточка объявления — screens.md 3.14. Открыта всем; контакт видят только вошедшие
 * (field access коллекции: гостю contactValue не приходит). Email автора не показываем никогда.
 * Чужое неопубликованное или истёкшее — 404; своё неопубликованное автор видит со статусом.
 */
export default async function ListingPage({ params, searchParams }: Props) {
  const { id } = await params
  const [session, user, sp] = await Promise.all([getSession(), getSessionDoc(), searchParams])
  if (session?.quietMode) notFound()
  const l = await getListingForViewer(id, user)
  if (!l) notFound()

  const price = listingPrice(l.type, l.price)
  const category = LISTING_CATEGORIES.find((c) => c.value === l.category)?.label ?? l.category
  const next = `/obyavleniya/${l.id}`
  const justCreated = sp.razmeshcheno === '1' && l.isMine

  return (
    <div data-wide className="flex flex-col gap-4 lg:gap-6">
      <nav aria-label="Назад" className="-ml-3">
        <ButtonLink
          href="/obyavleniya"
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Доска объявлений
        </ButtonLink>
      </nav>

      {justCreated ? (
        <Notice tone="success" title="Объявление на проверке" live>
          Обычно это занимает до суток. Статус виден в «Моих объявлениях».
        </Notice>
      ) : null}

      {/* ПК: слева фото и описание, справа — цена, контакт и детали (липко). Телефон: одной колонкой. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-6">
        <div className="lg:col-start-1 lg:row-start-1">
          <ListingPhotos listing={l} />
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <header className="flex flex-col gap-2">
            <ListingTypeTag type={l.type} className="self-start" />
            <h1 className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-ink">{l.title}</h1>
            {price ? <p className="font-display text-display font-semibold text-ink tabular-nums">{price}</p> : null}
            <p className="text-caption text-ink-muted">
              Размещено:{' '}
              <time dateTime={l.createdAt}>{relativeAge(l.createdAt).toLocaleLowerCase('ru')}</time>
            </p>
          </header>

          {!l.isPublic ? (
            <Notice title={`Статус: ${LISTING_STATUS_LABELS[l.status].toLocaleLowerCase('ru')}`}>
              Объявление видите только вы. Подробности и причина отклонения в «Моих объявлениях».
            </Notice>
          ) : null}

          <ContactBlock
            contact={l.contact}
            loggedIn={Boolean(user)}
            isMine={l.isMine}
            next={next}
          />

          <ListGroup aria-label="Коротко">
            <ListRow icon={<MapPin strokeWidth={1.75} />} label={l.district} description="Район" />
            <ListRow
              icon={<LayoutGrid strokeWidth={1.75} />}
              label={category}
              description="Категория"
            />
            {l.isPublic && l.expiresAt ? (
              <ListRow
                icon={<CalendarClock strokeWidth={1.75} />}
                label={`Объявление будет снято ${formatDayLong(toLocalDay(l.expiresAt))}`}
              />
            ) : null}
          </ListGroup>

          <div className="flex flex-col gap-2">
            <p className="text-caption text-ink-muted">
              Приложение не принимает оплату: расчёты напрямую между людьми. Не переводите
              предоплату незнакомым, лучше встретиться и посмотреть вещь.
            </p>
            {user && !l.isMine && l.isPublic ? (
              <ReportButton id={l.id} action={reportListing} />
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="about" className="flex flex-col gap-2">
            <SectionTitle id="about">Описание</SectionTitle>
            <Card padding="lg" className="max-w-[65ch] text-body break-words whitespace-pre-line">
              {l.body}
            </Card>
          </section>
          {l.category === 'strollers' ? <CarSeatNotice /> : null}
        </div>
      </div>
    </div>
  )
}

function ContactBlock({
  contact,
  loggedIn,
  isMine,
  next,
}: {
  contact: ListingContactView | null
  loggedIn: boolean
  isMine: boolean
  next: string
}) {
  if (!loggedIn) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-surface-sunken p-4">
        <p className="flex items-center gap-2 text-body-sm font-medium text-ink">
          <LockKeyhole aria-hidden="true" className="size-4 text-accent" strokeWidth={2} />
          Контакт автора виден после входа
        </p>
        <ButtonLink href={`/vhod?next=${encodeURIComponent(next)}`} size="lg" fullWidth>
          Войдите, чтобы увидеть контакт
        </ButtonLink>
      </div>
    )
  }
  if (!contact) return null
  const href = contact.kind === 'phone' ? telHref(contact.value) : normalizeVk(contact.value)
  const label = contact.kind === 'phone' ? `Позвонить: ${contact.value}` : 'Написать во ВКонтакте'
  if (!href) {
    return <p className="text-body text-ink">Контакт: {contact.value}</p>
  }
  return (
    <div className="flex flex-col gap-1">
      <ButtonLink
        href={href}
        size="lg"
        fullWidth
        {...(contact.kind === 'vk' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        icon={
          contact.kind === 'phone' ? (
            <Phone aria-hidden="true" className="size-5" strokeWidth={1.75} />
          ) : (
            <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.75} />
          )
        }
      >
        {label}
      </ButtonLink>
      {isMine ? (
        <p className="px-4 text-center text-caption text-ink-muted">
          Так ваш контакт видят вошедшие пользовательницы.
        </p>
      ) : null}
    </div>
  )
}
