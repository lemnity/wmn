import { ArrowRight, Droplets, TriangleAlert } from 'lucide-react'
import Link from 'next/link'

import { Kicker, Rule, SectionMark } from '@/components/editorial/Kicker'
import { Photo } from '@/components/editorial/Photo'
import { MaternityPreviewCard } from '@/components/home/MaternityPreviewCard'
import { currentWashing, formatDay, isWashingNow, mockEvents, mockMaternities } from '@/components/mock'
import { ButtonLink } from '@/components/ui/Button'

function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1]
  return forms[2]
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** Плавное появление при загрузке: fade + сдвиг 8px, ≤ 320ms, отключается при reduced-motion. */
const rise = 'transition-[opacity,translate] duration-300 ease-calm starting:translate-y-2 starting:opacity-0'

const textLink =
  'group inline-flex min-h-tap items-center gap-1.5 text-body-sm font-medium text-accent underline decoration-accent/40 decoration-1 underline-offset-4 hover:decoration-accent'

/** Главная для гостя — «обложка». Спецификация: docs/design/screens.md, 2.1 и раздел «Визуальный язык». */
export default function HomePage() {
  const washingNow = mockMaternities.find((m) => {
    const w = currentWashing(m)
    return w && isWashingNow(w)
  })
  const washingPeriod = washingNow ? currentWashing(washingNow) : undefined

  return (
    <div className="flex flex-col">
      {/* Обложка: одно заявление */}
      <section aria-labelledby="cover-title" className="flex flex-col pt-4 pb-10">
        <div className={`flex items-center justify-between ${rise}`}>
          <Kicker>Челябинск</Kicker>
          <Kicker>Выпуск 26.12</Kicker>
        </div>
        <Rule strong className="mt-2" />

        <h1
          id="cover-title"
          className={`mt-8 font-display text-[3rem] leading-[1.02] font-semibold tracking-[-0.025em] text-balance text-ink ${rise} delay-75`}
        >
          Где рожать <span className="font-medium italic text-accent">в&nbsp;Челябинске</span> — честно, из&nbsp;первых рук
        </h1>

        <div className={`mt-6 grid grid-cols-[1fr_2fr] gap-4 ${rise} delay-150`}>
          <span aria-hidden="true" className="mt-3 h-px bg-ink/40" />
          <p className="text-body-sm text-ink-muted">
            Дни мойки, даты экскурсий и видео изнутри присылают сами роддома. Мы проверяем и показываем, когда обновили.
          </p>
        </div>

        <div className={`mt-8 flex flex-col gap-1 ${rise} delay-200`}>
          <ButtonLink href="/podbor" size="lg" fullWidth icon={<ArrowRight aria-hidden="true" className="size-5" />}>
            Подобрать роддом за минуту
          </ButtonLink>
          <Link href="/roddoma" className={`${textLink} self-center`}>
            или посмотреть все роддома
          </Link>
        </div>
      </section>

      {/* Факт крупной цифрой + честное фото */}
      <section aria-label="О данных" className="flex flex-col gap-6 pb-12">
        <div className="grid grid-cols-[auto_1fr] items-end gap-4">
          <span aria-hidden="true" className="font-display text-[7rem] leading-[0.78] font-semibold tracking-[-0.05em] text-accent tabular-nums">
            {mockMaternities.length}
          </span>
          <p className="pb-1 text-body-sm text-ink">
            <span className="sr-only">{mockMaternities.length} </span>
            {plural(mockMaternities.length, ['роддом сам обновляет', 'роддома сами обновляют', 'роддомов сами обновляют'])} мойку и
            экскурсии.{' '}
            <span className="text-ink-muted">Дата правки видна в каждой карточке.</span>
          </p>
        </div>
        <Photo
          bleed
          ratio="16/9"
          alt="Вход в приёмное отделение перинатального центра, табличка и пандус"
          caption="Приёмное отделение — так выглядит вход со двора. Фото: команда проекта."
        />
      </section>

      {/* Сейчас: мойка */}
      {washingNow && washingPeriod ? (
        <aside aria-label="Сейчас" className="mb-12 flex gap-4 border-l-2 border-wash-warning py-1 pl-4">
          <Droplets aria-hidden="true" className="mt-1 size-5 shrink-0 text-wash-warning" strokeWidth={1.75} />
          <div className="flex flex-col gap-1">
            <Kicker className="text-wash-warning">Сейчас</Kicker>
            <p className="font-display text-title-sm font-semibold text-ink">
              {washingNow.shortName} на мойке до {formatDay(washingPeriod.endsAt)}
            </p>
            <p className="text-body-sm text-ink-muted">
              В эти дни роддом не принимает, вас направят в другой — это нормально.
            </p>
          </div>
        </aside>
      ) : null}

      {/* 01 Роддома */}
      <section aria-labelledby="s-maternities" className="pb-12">
        <SectionMark
          number="01"
          id="s-maternities"
          title="Роддома"
          aside={
            <Link href="/roddoma" className={textLink}>
              Все
            </Link>
          }
        />
        <ol className="mt-2 divide-y divide-ink/15">
          {mockMaternities.map((m, i) => (
            <li key={m.id}>
              <MaternityPreviewCard maternity={m} index={i} />
            </li>
          ))}
        </ol>
      </section>

      {/* 02 Афиша */}
      <section aria-labelledby="s-events" className="pb-12">
        <SectionMark
          number="02"
          id="s-events"
          title="Ближайшее"
          aside={
            <Link href="/sobytiya" className={textLink}>
              Афиша
            </Link>
          }
        />
        <ul className="mt-2 divide-y divide-ink/15">
          {mockEvents.map((e) => {
            const d = Number(e.startsAt.slice(8, 10))
            const m = Number(e.startsAt.slice(5, 7))
            return (
              <li key={e.id}>
                <Link href={`/sobytiya/${e.id}`} className="group grid grid-cols-[3.5rem_1fr] gap-4 py-5">
                  <span className="flex flex-col items-start">
                    <span className="font-display text-[2.25rem] leading-none font-semibold tabular-nums text-ink">{d}</span>
                    <span className="mt-1 text-caption font-medium uppercase tracking-[0.12em] text-ink-muted">
                      {MONTHS_SHORT[m - 1]}
                    </span>
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-body font-medium text-ink decoration-1 underline-offset-4 group-hover:underline">
                      {e.title}
                    </span>
                    <span className="text-caption text-ink-muted tabular-nums">
                      {e.startsAt.slice(11, 16)} · {e.place} · {e.price === 0 ? 'бесплатно' : `${e.price.toLocaleString('ru-RU')} ₽`}
                      {e.seatsLeft ? ` · осталось мест: ${e.seatsLeft}` : ''}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Красные флаги — полоса на всю ширину (разрешённое место для красного) */}
      <section aria-labelledby="s-flags" className="-mx-gutter mb-12 bg-urgent-soft px-gutter py-8">
        <div className="flex items-center gap-2 text-urgent-ink">
          <TriangleAlert aria-hidden="true" className="size-5" strokeWidth={1.75} />
          <Kicker className="text-urgent-ink">Красные флаги</Kicker>
        </div>
        <h2 id="s-flags" className="mt-3 font-display text-[2rem] leading-[1.1] font-semibold text-urgent-ink">
          Когда не ждать приёма
        </h2>
        <p className="mt-3 max-w-[34ch] text-body text-ink">
          Признаки, при которых звонят 103 сразу. Текст проверил акушер-гинеколог.
        </p>
        <Link
          href="/flagi"
          className="group mt-4 inline-flex min-h-tap items-center gap-2 text-body-sm font-semibold text-urgent-ink underline decoration-1 underline-offset-4"
        >
          Прочитать
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 ease-calm group-hover:translate-x-0.5" />
        </Link>
      </section>

      {/* 03 Подготовка — оглавлением, без карточек */}
      <section aria-labelledby="s-prep" className="pb-12">
        <SectionMark number="03" id="s-prep" title="Подготовка" />
        <ul className="mt-2 divide-y divide-ink/15">
          {[
            { href: '/sumka', title: 'Сумка в роддом', note: 'чек-лист на одном экране' },
            { href: '/podderzhka', title: 'Куда обратиться', note: 'психологи, НКО, телефоны доверия' },
            { href: '/obyavleniya', title: 'Доска объявлений', note: 'отдам, обменяю, ищу' },
          ].map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="group flex min-h-tap-lg items-baseline justify-between gap-4 py-4">
                <span className="font-display text-title-sm font-semibold text-ink decoration-1 underline-offset-4 group-hover:underline">
                  {item.title}
                </span>
                <span className="text-right text-caption text-ink-muted">{item.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Финал: зачем входить */}
      <section aria-labelledby="s-join" className="flex flex-col gap-5 pb-4">
        <Rule strong />
        <h2 id="s-join" className="font-display text-[1.75rem] leading-[1.2] text-ink italic">
          Ваша неделя, дела на сегодня и предупреждение, если ваш роддом закроется на мойку.
        </h2>
        <p className="text-body-sm text-ink-muted">
          Нужны только email и дата родов — или дата рождения ребёнка, если он уже родился. Дневник бесплатный.
        </p>
        <ButtonLink href="/vhod" variant="secondary" fullWidth>
          Войти по email или VK ID
        </ButtonLink>
        <p className="text-caption text-ink-muted">
          Информация справочная и не заменяет консультацию врача.
        </p>
      </section>
    </div>
  )
}
