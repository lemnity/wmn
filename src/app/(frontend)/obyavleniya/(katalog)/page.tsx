import { EyeOff, ListChecks, Plus } from 'lucide-react'
import type { Metadata } from 'next'

import { ListingRow } from '@/components/listings/ListingCards'
import { ListingFilters } from '@/components/listings/ListingFilters'
import { ListingTypeChips } from '@/components/listings/ListingTypeChips'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { plural } from '@/data/labels'
import { listPublishedListings } from '@/data/listings'
import { getSession } from '@/data/session'
import {
  LISTING_TYPES,
  hasActiveListingFilters,
  listingsHref,
  parseListingParams,
  type ListingType,
} from '@/lib/listings/options'

export const metadata: Metadata = {
  title: 'Доска объявлений — Мама рядом',
  description:
    'Отдам, нужно, обмен и продам: детские вещи, коляски, кроватки и одежда для беременных от мам Челябинска и области.',
}

export const dynamic = 'force-dynamic'

/**
 * Доска объявлений — screens.md 3.14. Смотреть могут все, размещать и видеть контакты — вошедшие.
 * Фильтры в URL, ленту фильтрует сервер; бесплатные первыми. Тихий режим: доски нет.
 */
export default async function ListingsPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getSession()

  if (session?.quietMode) {
    return (
      <div className="pt-8">
        <h1 className="sr-only">Доска объявлений</h1>
        <EmptyState
          icon={<EyeOff strokeWidth={1.75} />}
          title="В тихом режиме доска объявлений скрыта"
          description="Поддержка, дневник и «Срочно» остаются на месте. Вернуть доску можно в профиле."
          action={
            <ButtonLink href="/podderzhka" variant="secondary">
              Куда обратиться
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const filters = parseListingParams(await props.searchParams)
  // Счётчики чипов — по району и категории, без учёта типа; тип фильтруем здесь же.
  const all = await listPublishedListings({
    district: filters.district,
    category: filters.category,
  })
  const list = filters.type ? all.filter((l) => l.type === filters.type) : all
  const counts = Object.fromEntries([
    ['all', all.length],
    ...LISTING_TYPES.map((t) => [t.value, all.filter((l) => l.type === t.value).length]),
  ]) as Record<ListingType | 'all', number>
  const newHref = session
    ? '/obyavleniya/new'
    : `/vhod?next=${encodeURIComponent('/obyavleniya/new')}`

  return (
    <div data-wide className="flex flex-col gap-6 lg:gap-8">
      <ScreenTitle
        title="Доска объявлений"
        lead="Отдам, нужно, обмен: от мам Челябинска и области. Каждое объявление проверяет модератор."
        aside={
          <div className="hidden items-center gap-2 lg:flex">
            {session ? (
              <ButtonLink
                href="/obyavleniya/moi"
                variant="secondary"
                icon={<ListChecks aria-hidden="true" className="size-5" strokeWidth={1.75} />}
              >
                Мои объявления
              </ButtonLink>
            ) : null}
            <ButtonLink
              href={newHref}
              icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
            >
              Разместить
            </ButtonLink>
          </div>
        }
      />

      <div className="flex flex-col gap-3">
        <ListingTypeChips filters={filters} counts={counts} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ListingFilters filters={filters} />
          {session ? (
            <ButtonLink
              href="/obyavleniya/moi"
              variant="ghost"
              className="lg:hidden"
              icon={<ListChecks aria-hidden="true" className="size-5" strokeWidth={1.75} />}
            >
              Мои объявления
            </ButtonLink>
          ) : null}
        </div>
      </div>

      <section aria-labelledby="listings-list" className="flex flex-col gap-3">
        <SectionTitle
          id="listings-list"
          description={
            <span className="tabular-nums" aria-live="polite">
              {list.length} {plural(list.length, ['объявление', 'объявления', 'объявлений'])}
            </span>
          }
        >
          {filters.type
            ? LISTING_TYPES.find((t) => t.value === filters.type)?.label
            : 'Все объявления'}
        </SectionTitle>
        {list.length ? (
          <ul
            key={listingsHref(filters)}
            aria-label="Объявления"
            className="grid gap-3 motion-safe:animate-fade-in lg:grid-cols-2 lg:gap-4 lg:[&>li:last-child:nth-child(odd)]:col-span-2"
          >
            {list.map((l) => (
              <li key={l.id} className="flex">
                <ListingRow listing={l} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="В этом разделе пока пусто"
            description="Разместите первое объявление: модератор проверит его в течение суток."
            action={
              hasActiveListingFilters(filters) ? (
                <ButtonLink href={listingsHref({})} variant="secondary">
                  Сбросить фильтры
                </ButtonLink>
              ) : undefined
            }
          />
        )}
      </section>

      <p className="max-w-[65ch] text-caption text-ink-muted">
        Приложение не принимает оплату: расчёты напрямую между людьми. Нельзя размещать лекарства,
        грудное молоко, вскрытые смеси, медизделия и тесты.
      </p>

      {/* «Разместить» — липкая над навигацией на мобиле; на ПК кнопка в шапке. */}
      <div className="sticky bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1rem)] z-20 lg:hidden">
        <ButtonLink
          href={newHref}
          size="lg"
          fullWidth
          icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
          className="shadow-raised"
        >
          Разместить
        </ButtonLink>
      </div>
    </div>
  )
}
