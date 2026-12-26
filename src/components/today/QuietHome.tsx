import {
  ChevronRight,
  HeartHandshake,
  MessageCircle,
  NotebookPen,
  Phone,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'

import type { SupportContactView } from '@/data/types'

import { telHref } from '../shell/phone'
import { UrgentButton } from '../shell/UrgentButton'
import { Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'

export type QuietHomeProps = {
  psychologist?: SupportContactView
  hotline?: SupportContactView
}

/** Карточка-звонок (home.md 7): вся строка — tel:, нет телефона в базе — страница поддержки. */
function CallCard({
  contact,
  fallbackHref,
  icon: Icon,
  title,
}: {
  contact?: SupportContactView
  fallbackHref: string
  icon: LucideIcon
  title: string
}) {
  const href = contact?.phone ? telHref(contact.phone) : fallbackHref
  const caption = contact?.phone
    ? [contact.name, contact.hours].filter(Boolean).join(', ')
    : 'Контакты на странице поддержки'
  const classes =
    'flex min-h-[4.5rem] items-center gap-4 rounded-lg bg-surface px-5 py-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken'
  const body = (
    <>
      <Icon aria-hidden="true" className="size-6 shrink-0 text-accent" strokeWidth={1.75} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body font-semibold text-ink">{title}</span>
        {caption ? <span className="text-caption text-ink-muted">{caption}</span> : null}
      </span>
    </>
  )
  return href.startsWith('/') ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {body}
    </a>
  )
}

/**
 * Главная в тихом режиме (home.md 7): «Мы рядом», два больших контакта, дневник-архив, ИИ-помощник.
 * Ни недель, ни цифр, ни роддомов, ни плиток, ни знака логотипа (rules.md 1.6).
 */
export function QuietHome({ psychologist, hotline }: QuietHomeProps) {
  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-start gap-2 pt-4">
          <h1 className="font-display text-display font-semibold">
            Мы рядом
          </h1>
          <p className="max-w-[34ch] text-body text-on-hero-muted">
            Если захотите поговорить, контакты здесь. Дневник видите только вы.
          </p>
        </div>
      </HeroHeader>

      <Curtain>
        <section aria-label="Поддержка" className="flex flex-col gap-3">
          <CallCard
            contact={psychologist}
            fallbackHref="/podderzhka?tema=psychology"
            icon={Phone}
            title="Поговорить с психологом"
          />
          <CallCard
            contact={hotline}
            fallbackHref="/podderzhka?tema=crisis"
            icon={HeartHandshake}
            title="Телефон доверия"
          />
          <Link
            href="/podderzhka"
            className="inline-flex min-h-tap items-center gap-0.5 self-start px-4 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            Все контакты поддержки
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </section>

        <ListGroup aria-label="Моё">
          <ListRow
            href="/kabinet/dnevnik"
            icon={<NotebookPen strokeWidth={1.75} />}
            label="Дневник"
            value="Архив"
          />
          <ListRow href="/chat" icon={<MessageCircle strokeWidth={1.75} />} label="ИИ-помощник" />
        </ListGroup>

        <p className="px-4 text-caption text-ink-muted">Тихий режим можно выключить в профиле.</p>

        <UrgentButton size="block" />
      </Curtain>
    </div>
  )
}
