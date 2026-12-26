import {
  BadgeCheck,
  BriefcaseBusiness,
  ChevronLeft,
  GraduationCap,
  House,
  MapPin,
  MonitorSmartphone,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AdMark } from '@/components/specialists/AdMark'
import { ContactCta } from '@/components/specialists/ContactCta'
import { ContactsSection } from '@/components/specialists/ContactsSection'
import { SPECIALISTS_DISCLAIMER } from '@/components/specialists/Disclaimer'
import { whereLine } from '@/components/specialists/whereLine'
import { SpecialistPhoto } from '@/components/specialists/SpecialistCard'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { getSession, getSessionDoc } from '@/data/session'
import { contactsArePaid, getSpecialistBySlug } from '@/data/specialists'
import type { ContactsGate } from '@/lib/specialists/access'
import {
  FORMATS,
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
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.label)

  const experience = s.experienceYears
    ? `${s.experienceYears} ${plural(s.experienceYears, ['год', 'года', 'лет'])}`
    : null
  const formatIcon = (label: string) =>
    /онлайн/i.test(label) ? (
      <MonitorSmartphone strokeWidth={1.75} />
    ) : /дом/i.test(label) ? (
      <House strokeWidth={1.75} />
    ) : (
      <MapPin strokeWidth={1.75} />
    )

  return (
    <div className="flex flex-col">
      {/* Шапка по референсу: имя крупно слева, портрет справа. Без отзывов и рейтингов. */}
      <HeroHeader className="pb-16">
        <nav aria-label="Назад" className="-ml-3 mb-1">
          <ButtonLink
            href="/specialisty"
            variant="ghost"
            className="text-on-hero hover:bg-on-hero/10 lg:text-ink lg:hover:bg-accent-soft"
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Все специалисты
          </ButtonLink>
        </nav>
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2 pb-2">
            <h1 className="text-[1.875rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance lg:text-[2.5rem]">
              {s.name}
            </h1>
            <p className="text-body-sm font-medium">
              {s.specializations.map(specializationLabel).join(' · ')}
            </p>
            {s.verifiedAt ? (
              <p className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-surface/70 px-2.5 py-1 text-caption font-medium text-ink lg:bg-accent-soft">
                <BadgeCheck aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
                Документы проверены {formatDayLong(s.verifiedAt)}
              </p>
            ) : null}
            {s.isSponsored ? <AdMark advertiser={s.adAdvertiser} erid={s.adErid} className="mt-1" /> : null}
          </div>
          <SpecialistPhoto
            specialist={s}
            sizes="(min-width: 1024px) 208px, 152px"
            size="portrait"
            priority
            className="aspect-[4/5] w-[9.5rem] shrink-0 rounded-[1.75rem] shadow-card lg:w-52"
          />
        </div>
      </HeroHeader>

      <Curtain>
        {/* Три факта в белой полосе — заходит на шапку */}
        <dl className="-mt-12 grid grid-cols-3 divide-x divide-line rounded-lg bg-surface py-4 shadow-raised">
          <Fact icon={<BriefcaseBusiness strokeWidth={1.75} />} label="Опыт" value={experience ?? '—'} />
          <Fact
            icon={<MapPin strokeWidth={1.75} />}
            label="Формат"
            value={formats.length ? formats.join(', ') : '—'}
          />
          <Fact icon={<Wallet strokeWidth={1.75} />} label="Стоимость" value={s.priceFrom || 'По запросу'} />
        </dl>

        {s.districts.length || formats.length ? (
          <section aria-labelledby="where" className="flex flex-col gap-3">
            <h2 id="where" className="px-1 text-title-sm font-semibold text-ink">
              Где принимает
            </h2>
            <ul className="flex flex-wrap gap-2">
              {formats.map((f) => (
                <Pill key={f} icon={formatIcon(f)}>
                  {f}
                </Pill>
              ))}
              {s.districts.map((d) => (
                <Pill key={d} icon={<MapPin strokeWidth={1.75} />}>
                  {d}
                </Pill>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="about" className="flex flex-col gap-3">
          <h2 id="about" className="px-1 text-title-sm font-semibold text-ink">
            О себе
          </h2>
          <Card className="text-body whitespace-pre-line">{s.about}</Card>
        </section>

        {s.education ? (
          <section aria-labelledby="education" className="flex flex-col gap-3">
            <h2 id="education" className="flex items-center gap-2 px-1 text-title-sm font-semibold text-ink">
              <GraduationCap aria-hidden="true" className="size-5 text-accent" strokeWidth={1.75} />
              Образование и сертификаты
            </h2>
            <Card className="text-body-sm whitespace-pre-line">{s.education}</Card>
          </section>
        ) : null}

        <section id="contacts" aria-label="Контакты" className="scroll-mt-24">
          <ContactsSection gate={gate} contacts={s.contacts} contactsPaid={contactsArePaid()} slug={s.slug} />
        </section>

        <Notice tone="info" title="Важно">
          {SPECIALISTS_DISCLAIMER}
          {s.specializations.includes('massage') ? ' Массаж в каталоге — только немедицинский, без лечебных показаний.' : ''}
          {s.specializations.includes('psychologist')
            ? ' Психолог не ставит диагнозы и не назначает лекарства; если нужна психотерапия — к врачу-психотерапевту.'
            : ''}
        </Notice>

        <ContactCta />
      </Curtain>

    </div>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 px-2 text-center">
      <span aria-hidden="true" className="text-accent [&_svg]:size-5">
        {icon}
      </span>
      <dt className="order-last text-caption text-ink-muted">{label}</dt>
      <dd className="line-clamp-2 text-body-sm leading-tight font-semibold text-ink">{value}</dd>
    </div>
  )
}

function Pill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex min-h-10 items-center gap-2 rounded-pill bg-surface px-4 text-body-sm font-medium text-ink shadow-xs [&_svg]:size-4 [&_svg]:text-accent">
      {icon}
      {children}
    </li>
  )
}
