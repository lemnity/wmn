import { BadgeCheck, BriefcaseBusiness, ChevronLeft, GraduationCap, MapPin, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AdMark } from '@/components/specialists/AdMark'
import { ContactsSection } from '@/components/specialists/ContactsSection'
import { SPECIALISTS_DISCLAIMER } from '@/components/specialists/Disclaimer'
import { whereLine } from '@/components/specialists/SpecialistRow'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { getSession, getSessionDoc } from '@/data/session'
import { contactsArePaid, getSpecialistBySlug } from '@/data/specialists'
import type { ContactsGate } from '@/lib/specialists/access'
import {
  FORMATS,
  primarySpecialization,
  specializationEmoji,
  specializationLabel,
} from '@/lib/specialists/specializations'

type Props = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const s = await getSpecialistBySlug(slug, null)
  if (!s) return { title: 'Специалист не найден — Мама рядом' }
  return {
    title: `${s.name} — ${s.specializations.map(specializationLabel).join(', ')} — Мама рядом`,
    description: `${s.specializations.map(specializationLabel).join(', ')}. ${whereLine(s)}. Документы проверены редакцией.`,
  }
}

/**
 * Карточка специалиста — screens.md 3.27. Карточка открыта всем; контакты отдаёт сервер
 * только при доступе (field access), иначе — пейволл. Неопубликованная карточка → 404.
 */
export default async function SpecialistPage({ params }: Props) {
  const { slug } = await params
  const [session, user] = await Promise.all([getSession(), getSessionDoc()])
  const s = await getSpecialistBySlug(slug, user)
  if (!s) notFound()

  const gate: ContactsGate = s.contacts ? 'open' : session ? 'paywall' : 'login'
  const primary = primarySpecialization(s.specializations)
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.label)

  return (
    <div className="flex flex-col">
      <HeroHeader className="pb-14">
        <nav aria-label="Назад" className="-ml-3 mb-2">
          <ButtonLink
            href="/specialisty"
            variant="ghost"
            className="text-on-hero hover:bg-on-hero/10"
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Все специалисты
          </ButtonLink>
        </nav>
        <div className="flex items-start gap-4">
          {s.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- фото из медиатеки Payload, размеры уже нарезаны
            <img
              src={s.photoUrl}
              alt=""
              className="size-20 shrink-0 rounded-pill border-4 border-surface object-cover shadow-card"
            />
          ) : (
            <span
              aria-hidden="true"
              className="emoji inline-flex size-20 shrink-0 items-center justify-center rounded-pill border-4 border-surface bg-surface text-[2.25rem] leading-none shadow-card select-none"
            >
              {specializationEmoji(primary)}
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-1 pt-1">
            <h1 className="text-title font-bold text-balance">{s.name}</h1>
            <p className="text-body-sm text-on-hero-muted">{s.specializations.map(specializationLabel).join(' · ')}</p>
            {s.isSponsored ? <AdMark advertiser={s.adAdvertiser} erid={s.adErid} className="mt-1" /> : null}
          </div>
        </div>
      </HeroHeader>

      <Curtain>
        <ListGroup aria-label="Коротко">
          <ListRow
            icon={<BadgeCheck strokeWidth={1.75} />}
            label="Документы проверены"
            value={s.verifiedAt ? formatDayLong(s.verifiedAt) : undefined}
          />
          {s.districts.length || formats.length ? (
            <ListRow
              icon={<MapPin strokeWidth={1.75} />}
              label={formats.join(', ') || 'Где принимает'}
              description={s.districts.length ? s.districts.join(', ') : undefined}
            />
          ) : null}
          {s.experienceYears ? (
            <ListRow
              icon={<BriefcaseBusiness strokeWidth={1.75} />}
              label="Опыт"
              value={`${s.experienceYears} ${plural(s.experienceYears, ['год', 'года', 'лет'])}`}
            />
          ) : null}
          {s.priceFrom ? <ListRow icon={<Wallet strokeWidth={1.75} />} label="Стоимость" description={s.priceFrom} /> : null}
        </ListGroup>

        <section aria-labelledby="about" className="flex flex-col gap-2">
          <h2 id="about" className="px-4 text-body-sm font-semibold text-ink">
            О себе
          </h2>
          <Card className="text-body whitespace-pre-line">{s.about}</Card>
        </section>

        {s.education ? (
          <section aria-labelledby="education" className="flex flex-col gap-2">
            <h2 id="education" className="flex items-center gap-2 px-4 text-body-sm font-semibold text-ink">
              <GraduationCap aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
              Образование и сертификаты
            </h2>
            <Card className="text-body-sm whitespace-pre-line">{s.education}</Card>
          </section>
        ) : null}

        <ContactsSection gate={gate} contacts={s.contacts} contactsPaid={contactsArePaid()} slug={s.slug} />

        <Notice tone="info" title="Важно">
          {SPECIALISTS_DISCLAIMER}
          {s.specializations.includes('massage') ? ' Массаж в каталоге — только немедицинский, без лечебных показаний.' : ''}
          {s.specializations.includes('psychologist')
            ? ' Психолог не ставит диагнозы и не назначает лекарства; если нужна психотерапия — к врачу-психотерапевту.'
            : ''}
        </Notice>
      </Curtain>
    </div>
  )
}
