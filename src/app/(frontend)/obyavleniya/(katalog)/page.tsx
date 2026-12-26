import { EyeOff, ListChecks, Plus } from 'lucide-react'
import type { Metadata } from 'next'

import { ListingRow } from '@/components/listings/ListingCards'
import { ListingFilters } from '@/components/listings/ListingFilters'
import { ListingTypeChips } from '@/components/listings/ListingTypeChips'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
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
    <div data-wide className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col gap-4 pt-2 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-[60ch] flex-col gap-2">
            <h1 className="text-display font-semibold text-balance">Доска объявлений</h1>
            <p className="text-body-sm text-on-hero-muted lg:text-ink-muted">
              Отдам, нужно, обмен — от мам Челябинска и области. Каждое объявление проверяет
              модератор.
            </p>
          </div>
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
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
        </div>
        <ListingTypeChips filters={filters} counts={counts} />
      </HeroHeader>

      <Curtain>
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

        <section aria-labelledby="listings-list" className="flex flex-col gap-2">
          <h2 id="listings-list" className="px-4 text-body-sm font-semibold text-ink lg:px-1">
            {filters.type
              ? LISTING_TYPES.find((t) => t.value === filters.type)?.label
              : 'Все объявления'}
            <span className="font-normal text-ink-muted tabular-nums" aria-live="polite">
              {' · '}
              {list.length} {plural(list.length, ['объявление', 'объявления', 'объявлений'])}
            </span>
          </h2>
          {list.length ? (
            <ul aria-label="Объявления" className="grid gap-3 lg:grid-cols-2 lg:gap-4">
              {list.map((l) => (
                <li key={l.id} className="flex">
                  <ListingRow listing={l} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Пока нет объявлений в этом разделе. Разместите первое."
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

        <p className="px-4 text-caption text-ink-muted lg:px-1">
          Приложение не принимает оплату: расчёты — напрямую между людьми. Нельзя размещать
          лекарства, грудное молоко, вскрытые смеси, медизделия и тесты.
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
      </Curtain>
    </div>
  )
}
