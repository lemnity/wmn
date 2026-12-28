import {
  BadgeCheck,
  BriefcaseBusiness,
  ChevronLeft,
  House,
  MapPin,
  MonitorSmartphone,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AdMark } from '@/components/specialists/AdMark'
import { BookingCalendar } from '@/components/specialists/BookingCalendar'
import { ContactCta } from '@/components/specialists/ContactCta'
import { ContactsSection } from '@/components/specialists/ContactsSection'
import { SPECIALISTS_DISCLAIMER } from '@/components/specialists/Disclaimer'
import { whereLine } from '@/components/specialists/whereLine'
import { SpecialistPhoto } from '@/components/specialists/SpecialistCard'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { getSession, getSessionDoc } from '@/data/session'
import { getSpecialistSchedule } from '@/data/specialistBookings'
import { contactsArePaid, getSpecialistBySlug } from '@/data/specialists'
import type { ContactsGate } from '@/lib/specialists/access'
import { FORMATS, specializationLabel } from '@/lib/specialists/specializations'

import { submitSpecialistBooking } from './actions'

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

  const now = new Date()
  const schedule = await getSpecialistSchedule(s.id, user, now)

  const gate: ContactsGate = s.contacts ? 'open' : session ? 'paywall' : 'login'
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.label)
  // «Онлайн, приём в кабинете»: в перечислении со строчной, кроме первого.
  const formatsLine = formats
    .map((f, i) => (i === 0 ? f : f.charAt(0).toLowerCase() + f.slice(1)))
    .join(', ')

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
    <div data-wide className="flex flex-col gap-6 lg:gap-8">
      <nav aria-label="Назад" className="-ml-3">
        <ButtonLink
          href="/specialisty"
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Все специалисты
        </ButtonLink>
      </nav>

      {/* Шапка: портрет и имя. Без отзывов и рейтингов. */}
      <header className="flex items-start gap-4 sm:gap-6">
        <SpecialistPhoto
          specialist={s}
          sizes="(min-width: 1024px) 208px, (min-width: 640px) 128px, 112px"
          size="portrait"
          priority
          className="aspect-[4/5] w-24 shrink-0 rounded-xl min-[390px]:w-28 sm:w-32 lg:w-52"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-ink lg:text-display-lg">
            {s.name}
          </h1>
          <p className="text-body-sm font-medium text-ink">
            {s.specializations.map(specializationLabel).join(', ')}
          </p>
          {s.verifiedAt ? (
            <p className="inline-flex w-fit items-start gap-1.5 rounded-md bg-accent-soft px-2.5 py-1.5 text-caption leading-snug font-medium text-accent-ink">
              <BadgeCheck aria-hidden="true" className="mt-px size-4 shrink-0" strokeWidth={1.75} />
              Документы проверены {formatDayLong(s.verifiedAt)}
            </p>
          ) : null}
          {s.isSponsored ? (
            <AdMark advertiser={s.adAdvertiser} erid={s.adErid} className="mt-1" />
          ) : null}
        </div>
      </header>

      {/*
        Две колонки на ПК без привязки к строкам: каждая колонка — свой поток (слева о себе, образование,
        запись, «Важно»; справа факты, где принимает, контакты), поэтому дыр не бывает. На телефоне обёртки
        колонок — `contents`, и порядок задают order-*: факты → о себе, образование, запись → контакты → «Важно».
      */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-x-10 lg:gap-y-8">
        <div className="contents lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-8">
          <div className="order-1 flex flex-col gap-8">
            <dl className="overflow-hidden rounded-lg bg-surface">
              <Fact
                icon={<BriefcaseBusiness strokeWidth={1.75} />}
                label="Опыт"
                value={experience ?? 'Не указан'}
              />
              <Fact
                icon={<MapPin strokeWidth={1.75} />}
                label="Формат"
                value={formatsLine || 'Не указан'}
              />
              <Fact
                icon={<Wallet strokeWidth={1.75} />}
                label="Стоимость"
                value={s.priceFrom || 'По запросу'}
              />
            </dl>
            {s.districts.length || formats.length ? (
              <section aria-labelledby="where" className="flex flex-col gap-3">
                <SectionTitle id="where" size="sm">
                  Где принимает
                </SectionTitle>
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
          </div>
          <div className="order-3">
            <section id="contacts" aria-label="Контакты" className="scroll-mt-24">
              <ContactsSection
                gate={gate}
                contacts={s.contacts}
                contactsPaid={contactsArePaid()}
                slug={s.slug}
              />
            </section>
          </div>
        </div>
        <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:gap-8">
          <div className="order-2 flex flex-col gap-8">
            <section aria-labelledby="about" className="flex flex-col gap-3">
              <SectionTitle id="about">О себе</SectionTitle>
              <p className="max-w-[65ch] text-body whitespace-pre-line text-ink">{s.about}</p>
            </section>
            {s.education ? (
              <section aria-labelledby="education" className="flex flex-col gap-3">
                <SectionTitle id="education">Образование и сертификаты</SectionTitle>
                <p className="max-w-[65ch] text-body-sm whitespace-pre-line text-ink">
                  {s.education}
                </p>
              </section>
            ) : null}
            {/* Запись — под образованием: сначала узнать специалиста, потом выбрать время */}
            {schedule.length ? (
              <section id="zapis" aria-labelledby="zapis-title" className="scroll-mt-24">
                <BookingCalendar
                  slug={s.slug}
                  specialistName={s.name}
                  slots={schedule}
                  nowIso={now.toISOString()}
                  showFormat={s.formats.length > 1}
                  viewer={
                    user
                      ? { defaultName: user.name?.trim() ?? '', defaultPhone: user.phone ?? '' }
                      : null
                  }
                  action={submitSpecialistBooking.bind(null, s.slug)}
                />
              </section>
            ) : null}
          </div>
          <div className="order-4">
            <Notice tone="info" title="Важно">
              {SPECIALISTS_DISCLAIMER}
              {s.specializations.includes('massage')
                ? ' Массаж в каталоге только немедицинский, без лечебных показаний.'
                : ''}
              {s.specializations.includes('psychologist')
                ? ' Психолог не ставит диагнозы и не назначает лекарства; если нужна психотерапия, обратитесь к врачу-психотерапевту.'
                : ''}
            </Notice>
          </div>
        </div>
      </div>

      {schedule.length ? (
        <ContactCta targetId="zapis" variant="booking" hideWhenVisible={['zapis', 'contacts']} />
      ) : (
        <ContactCta />
      )}
    </div>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="relative flex min-h-tap-lg items-center gap-4 px-4 py-3 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:h-px not-first:before:bg-line">
      <span aria-hidden="true" className="text-accent [&_svg]:size-[22px]">
        {icon}
      </span>
      <dt className="flex-1 text-body-sm text-ink-muted">{label}</dt>
      <dd className="max-w-[60%] text-right text-body-sm font-semibold text-ink">{value}</dd>
    </div>
  )
}

function Pill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex min-h-10 items-center gap-2 rounded-pill bg-surface px-4 text-body-sm font-medium text-ink [&_svg]:size-4 [&_svg]:text-accent">
      {icon}
      {children}
    </li>
  )
}
