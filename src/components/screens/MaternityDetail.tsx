import { Bookmark, Clock, Droplets, MapPin, Phone, Play } from 'lucide-react'

import { Kicker, Rule, SectionMark } from '../editorial/Kicker'
import { Photo } from '../editorial/Photo'
import { formatDateTime, formatDay, formatRange, type Maternity } from '../mock'
import { telHref } from '../shell/phone'
import { ButtonLink } from '../ui/Button'

const staff = [
  { name: 'Елена Викторовна', role: 'Заведующая родильным отделением', years: 'стаж 22 года' },
  { name: 'Ирина Сергеевна', role: 'Старшая акушерка', years: 'стаж 15 лет' },
  { name: 'Наталья Олеговна', role: 'Неонатолог', years: 'стаж 11 лет' },
]

/**
 * Карточка роддома — журнальный материал: обложка на всю ширину, крупное название,
 * факты строками через линейки, сотрудники портретной лентой. Спецификация: screens.md, 2.4.
 */
export function MaternityDetail({ maternity }: { maternity: Maternity }) {
  const washing = maternity.washingPeriods[0]
  const phone = maternity.phones[0]
  return (
    <article className="flex flex-col">
      <Photo
        bleed
        ratio="16/9"
        alt={`${maternity.shortName}: главный вход с ориентиром — остановка и пандус`}
        caption="Главный вход. Фото: команда проекта, декабрь 2026."
      />

      <header className="mt-6 flex flex-col gap-3">
        <Kicker>{maternity.district.replace(' район', '')}</Kicker>
        <h1 className="font-display text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.02em] text-balance">
          {maternity.name}
        </h1>
        <p className="flex items-start gap-2 text-body text-ink-muted">
          <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" strokeWidth={1.75} />
          {maternity.city}, {maternity.address}
        </p>
      </header>

      {washing ? (
        <aside aria-label="Мойка" className="-mx-gutter mt-6 bg-wash-warning-soft px-gutter py-5">
          <div className="flex items-start gap-3 text-wash-warning-ink">
            <Droplets aria-hidden="true" className="mt-1 size-5 shrink-0" strokeWidth={1.75} />
            <div>
              <p className="font-display text-[1.375rem] leading-[1.25] font-semibold">
                Мойка {formatRange(washing.startsAt, washing.endsAt)}
              </p>
              <p className="mt-1 text-body-sm">В эти дни роддом не принимает, вас направят в другой, это нормально.</p>
            </div>
          </div>
        </aside>
      ) : null}

      <div className="mt-6 grid grid-cols-[1fr_auto_auto] gap-2">
        <ButtonLink href={telHref(phone.value)} variant="secondary" icon={<Phone aria-hidden="true" className="size-5" strokeWidth={1.75} />}>
          Позвонить
        </ButtonLink>
        <ButtonLink href="https://yandex.ru/maps/" variant="secondary" target="_blank" rel="noopener noreferrer" aria-label="Маршрут в Яндекс Картах">
          Маршрут
        </ButtonLink>
        <button
          type="button"
          aria-label="Сделать моим роддомом"
          title="Сделать моим роддомом"
          className="inline-flex size-tap items-center justify-center rounded-md border border-border bg-surface text-accent hover:bg-accent-soft"
        >
          <Bookmark aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </button>
      </div>
      <p className="mt-3 text-caption text-ink-muted tabular-nums">
        Обновлено {formatDay(maternity.contentUpdatedAt)} сотрудником роддома
      </p>

      {/* 01 Видео */}
      {maternity.hasVideo ? (
        <section aria-labelledby="m-video" className="mt-12">
          <SectionMark number="01" id="m-video" title="Изнутри" />
          <div className="relative mt-4">
            <Photo ratio="16/9" alt="Видеоэкскурсия: родзал, палата, душ — 6 минут, с субтитрами" />
            <span aria-hidden="true" className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-pill bg-surface text-accent shadow-raised">
              <Play className="ml-1 size-7" strokeWidth={1.75} />
            </span>
          </div>
          <p className="mt-2 text-caption text-ink-muted">6 минут · субтитры · без автозапуска</p>
        </section>
      ) : null}

      {/* 02 Экскурсии */}
      <section aria-labelledby="m-exc" className="mt-12">
        <SectionMark number="02" id="m-exc" title="Экскурсии" />
        {maternity.nextExcursionAt ? (
          <div className="mt-4 flex items-end justify-between gap-4 border-b border-ink/15 pb-4">
            <div>
              <p className="font-display text-[2.25rem] leading-none font-semibold tabular-nums">
                {formatDateTime(maternity.nextExcursionAt).split(',')[0]}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-body-sm text-ink-muted tabular-nums">
                <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {maternity.nextExcursionAt.slice(11, 16)} · осталось 6 мест
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-body text-ink-muted">Ближайших дат пока нет. Роддом обычно публикует их за 2–3 недели.</p>
        )}
        <ButtonLink href={`/roddoma/${maternity.slug}/ekskursiya`} size="lg" fullWidth className="mt-6">
          Записаться на экскурсию
        </ButtonLink>
      </section>

      {/* 03 Люди */}
      <section aria-labelledby="m-staff" className="mt-12">
        <SectionMark number="03" id="m-staff" title="Кто вас встретит" />
        <ul className="-mx-gutter mt-4 flex snap-x gap-4 overflow-x-auto px-gutter pb-2 [scrollbar-width:none]">
          {staff.map((p) => (
            <li key={p.name} className="w-[11.5rem] shrink-0 snap-start">
              <Photo ratio="4/5" alt={`${p.name}, портрет по пояс в рабочей форме`} />
              <p className="mt-3 font-display text-body font-semibold">{p.name}</p>
              <p className="text-caption text-ink-muted">{p.role}</p>
              <p className="text-caption text-ink-muted">{p.years}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 04 Условия */}
      <section aria-labelledby="m-services" className="mt-12">
        <SectionMark number="04" id="m-services" title="Условия" />
        <dl className="mt-2 divide-y divide-ink/15">
          {maternity.services.map((s) => (
            <div key={s} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-body">{s}</dt>
              <dd className="text-caption font-medium uppercase tracking-[0.12em] text-success">есть</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 05 Контакты */}
      <section aria-labelledby="m-contacts" className="mt-12">
        <SectionMark number="05" id="m-contacts" title="Контакты" />
        <ul className="mt-2 divide-y divide-ink/15">
          {maternity.phones.map((p) => (
            <li key={p.value}>
              <a href={telHref(p.value)} className="flex min-h-tap-lg items-baseline justify-between gap-4 py-3">
                <span className="text-caption font-medium uppercase tracking-[0.12em] text-ink-muted">{p.label}</span>
                <span className="font-display text-title-sm font-semibold tabular-nums text-accent">{p.value}</span>
              </a>
            </li>
          ))}
        </ul>
        <Rule className="mt-8" />
        <p className="mt-3 text-caption text-ink-muted">
          Данные присылает роддом. Если что-то не совпадает, сообщите нам — проверим за день.
        </p>
      </section>
    </article>
  )
}
