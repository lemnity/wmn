import { Lock, MapPin, Trash2, LockKeyhole } from 'lucide-react'
import type { Metadata } from 'next'

import { ButtonLink, Card, Curtain, HeroHeader, ListGroup, ListRow } from '@/components/ui'
import { getPayloadClient } from '@/data/payload'
import { getSession } from '@/data/session'
import { CONSENT_VERSION } from '@/lib/auth/consentVersion'
import { hasConsent } from '@/lib/auth/consents'
import { safeNext } from '@/lib/auth/safeNext'

import { saveConsents } from './actions'
import { ConsentForm } from './ConsentForm'
import { HEALTH_CONSENT, PD_CONSENT } from './consentTexts'

export const metadata: Metadata = {
  title: 'Ваши данные — Мама рядом',
  robots: { index: false },
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Согласия — screens.md 3.16. Гостья видит тексты (сюда ведёт ссылка «политика» со входа),
 * вошедшая — ещё и форму с двумя отдельными согласиями.
 */
export default async function SoglasiyaPage({ searchParams }: Props) {
  const raw = (await searchParams).next
  const next = safeNext(Array.isArray(raw) ? raw[0] : raw)
  const session = await getSession()

  let hasPd = false
  let hasHealth = false
  if (session) {
    const payload = await getPayloadClient()
    ;[hasPd, hasHealth] = await Promise.all([
      hasConsent(payload, session.id, 'pd'),
      hasConsent(payload, session.id, 'health'),
    ])
  }

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-4 pb-2 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-16 items-center justify-center rounded-pill bg-surface text-accent shadow-card"
          >
            <LockKeyhole className="size-7" strokeWidth={1.75} />
          </span>
          <h1 className="text-title font-bold">Ваши данные</h1>
          <p className="text-body-sm text-on-hero-muted">Храним только нужное и бережно</p>
        </div>
      </HeroHeader>

      <Curtain>
        <ListGroup aria-label="Как мы храним данные">
          <ListRow
            icon={<Lock strokeWidth={1.75} />}
            label="Что храним"
            description="Email, имя, город, этап и дату — больше ничего не спрашиваем"
          />
          <ListRow icon={<MapPin strokeWidth={1.75} />} label="Где" description="На серверах в России" />
          <ListRow
            icon={<Trash2 strokeWidth={1.75} />}
            label="Как удалить"
            description="Одной кнопкой в профиле — вместе со всеми записями"
          />
        </ListGroup>

        {session ? (
          <ConsentForm action={saveConsents} next={next} hasPd={hasPd} hasHealth={hasHealth} />
        ) : (
          <ButtonLink href={`/vhod?next=${encodeURIComponent('/soglasiya')}`} size="lg" fullWidth>
            Войти, чтобы дать согласие
          </ButtonLink>
        )}

        <Card as="section" id="politika" padding="lg" className="flex flex-col gap-2 scroll-mt-20">
          <h2 className="text-title-sm font-semibold">{PD_CONSENT.title}</h2>
          {PD_CONSENT.body.map((p) => (
            <p key={p} className="text-body-sm text-ink-muted">
              {p}
            </p>
          ))}
        </Card>
        <Card as="section" id="zdorovie" padding="lg" className="flex flex-col gap-2 scroll-mt-20">
          <h2 className="text-title-sm font-semibold">{HEALTH_CONSENT.title}</h2>
          {HEALTH_CONSENT.body.map((p) => (
            <p key={p} className="text-body-sm text-ink-muted">
              {p}
            </p>
          ))}
        </Card>
        <p className="px-4 text-caption text-ink-muted">Редакция документов: {CONSENT_VERSION}</p>
      </Curtain>
    </div>
  )
}
