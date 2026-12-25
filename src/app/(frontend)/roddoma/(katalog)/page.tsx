import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'

import { CatalogFilters } from '@/components/catalog/CatalogFilters'
import {
  catalogHref,
  hasActiveFilters,
  parseCatalogParams,
} from '@/components/catalog/catalogQuery'
import { MaternityRow } from '@/components/catalog/MaternityRow'
import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { List } from '@/components/ui/ListItem'
import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { getMaternitiesSummary, listMaternities } from '@/data/maternities'

export const metadata: Metadata = {
  title: 'Роддома Челябинска и области — Скоро встреча',
  description:
    'Адреса, телефоны, услуги, дни мойки и экскурсии роддомов. Данные присылают сами роддома.',
}

/** Каталог читает БД на каждый запрос: дни мойки и экскурсии меняются в течение дня. */
export const dynamic = 'force-dynamic'

/** Каталог роддомов — screens.md 3.3. Фильтры живут в URL и применяются на сервере. */
export default async function CatalogPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = parseCatalogParams(await props.searchParams)
  const [list, summary] = await Promise.all([listMaternities(filters), getMaternitiesSummary()])
  const filtered = hasActiveFilters(filters)

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle
        title="Роддома"
        lead={
          <span className="tabular-nums">
            {summary.total} {plural(summary.total, ['роддом', 'роддома', 'роддомов'])}
            {summary.lastUpdated ? ` · обновлено ${formatDayLong(summary.lastUpdated)}` : ''}. Дни
            мойки и экскурсии присылают сами роддома.
          </span>
        }
      />

      <CatalogFilters filters={filters} />

      <section aria-labelledby="catalog-list" className="flex flex-col gap-2">
        <h2 id="catalog-list" className="sr-only">
          Список роддомов
        </h2>
        {filtered ? (
          <p className="px-1 text-caption text-ink-muted tabular-nums" aria-live="polite">
            Нашли {list.length} {plural(list.length, ['роддом', 'роддома', 'роддомов'])}
          </p>
        ) : null}
        {list.length ? (
          <List aria-label="Роддома">
            {list.map((m) => (
              <MaternityRow key={m.id} maternity={m} />
            ))}
          </List>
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
                Сумка в роддом
              </ButtonLink>
            }
          />
        )}
      </section>

      <Card
        as="aside"
        tone="accent"
        padding="lg"
        aria-label="Подбор роддома"
        className="flex flex-col gap-3"
      >
        <p className="text-title-sm font-semibold">Не знаете, какой выбрать?</p>
        <p className="text-body-sm text-ink-muted">
          Пять коротких вопросов — и мы покажем два-три подходящих роддома с причинами.
        </p>
        <ButtonLink href="/podbor" icon={<ArrowRight aria-hidden="true" className="size-5" />}>
          Подобрать за минуту
        </ButtonLink>
      </Card>
    </div>
  )
}
