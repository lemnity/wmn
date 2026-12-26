import type { Metadata } from 'next'
import Link from 'next/link'

import { CatalogFilters } from '@/components/catalog/CatalogFilters'
import {
  catalogHref,
  hasActiveFilters,
  parseCatalogParams,
} from '@/components/catalog/catalogQuery'
import { MaternityCard } from '@/components/catalog/MaternityRow'
import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ServicesMatrix } from '@/components/catalog/ServicesMatrix'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { plural } from '@/data/labels'
import { getMaternitiesSummary, listMaternities } from '@/data/maternities'

export const metadata: Metadata = {
  title: 'Роддома Челябинска и области — Мама рядом',
  description:
    'Адреса, телефоны, услуги, санитарные дни и экскурсии роддомов. Данные присылают сами роддома.',
}

/** Каталог читает БД на каждый запрос: санитарные дни и экскурсии меняются в течение дня. */
export const dynamic = 'force-dynamic'

/** Каталог роддомов — screens.md 3.3. Фильтры живут в URL и применяются на сервере. */
export default async function CatalogPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const filters = parseCatalogParams(sp)
  const [list, summary] = await Promise.all([listMaternities(filters), getMaternitiesSummary()])
  const filtered = hasActiveFilters(filters)
  const today = todayLocalDay()
  const filterKey = catalogHref(filters)

  return (
    <div data-wide className="flex flex-col gap-6 lg:gap-8">
      <ScreenTitle
        title="Роддома"
        lead={
          <>
            <span className="tabular-nums">
              {summary.total} {plural(summary.total, ['роддом', 'роддома', 'роддомов'])} в каталоге
              {summary.lastUpdated ? `, данные от ${formatDayLong(summary.lastUpdated)}` : ''}.
            </span>{' '}
            Санитарные дни и экскурсии присылают сами роддома.
          </>
        }
      />

      <CatalogFilters filters={filters} />

      <section aria-labelledby="catalog-list" className="flex flex-col gap-3">
        <h2 id="catalog-list" className="sr-only">
          Список роддомов
        </h2>
        {filtered ? (
          <p className="text-body-sm text-ink-muted tabular-nums" aria-live="polite">
            Нашли {list.length} {plural(list.length, ['роддом', 'роддома', 'роддомов'])}
          </p>
        ) : null}
        {list.length ? (
          <ul
            key={filterKey}
            aria-label="Роддома"
            className="grid gap-3 motion-safe:animate-fade-in xl:grid-cols-2 xl:gap-4 xl:[&>li:last-child:nth-child(odd)]:col-span-2"
          >
            {list.map((m) => (
              <li key={m.id} className="flex min-w-0">
                <MaternityCard maternity={m} today={today} className="min-w-0 flex-1" />
              </li>
            ))}
          </ul>
        ) : filtered ? (
          <EmptyState
            title="Под эти условия роддомов нет"
            description="Попробуйте убрать один фильтр."
            action={
              <ButtonLink href={catalogHref({})} variant="secondary">
                Сбросить фильтры
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            title="Роддома скоро появятся"
            description="Мы собираем данные от роддомов. Пока можно собрать сумку в роддом."
            action={
              <ButtonLink href="/sumka" variant="secondary">
                Собрать сумку
              </ButtonLink>
            }
          />
        )}
      </section>

      {list.length >= 2 ? (
        <section aria-labelledby="catalog-compare" className="flex flex-col gap-3">
          <SectionTitle id="catalog-compare" description="Отмечено то, что роддом указал сам.">
            Сравнить условия
          </SectionTitle>
          <ServicesMatrix list={list} />
        </section>
      ) : null}

      <aside
        aria-label="Подбор роддома"
        className="flex flex-col gap-4 rounded-xl bg-inverse p-6 text-on-inverse lg:flex-row lg:items-center lg:justify-between lg:p-8"
      >
        <div className="flex flex-col gap-2">
          <p className="font-display text-title-sm font-semibold tracking-[-0.01em]">
            Не знаете, какой выбрать?
          </p>
          <p className="max-w-[48ch] text-body-sm text-on-inverse-muted">
            Ответьте на пять вопросов, и мы покажем подходящие роддома и почему они подходят.
          </p>
        </div>
        <Link
          href="/podbor"
          className="inline-flex min-h-tap-lg shrink-0 items-center justify-center rounded-pill bg-on-inverse-accent px-7 text-body font-semibold text-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse focus-visible:outline-on-inverse-accent motion-safe:active:scale-[0.97]"
        >
          Подобрать роддом
        </Link>
      </aside>
    </div>
  )
}
