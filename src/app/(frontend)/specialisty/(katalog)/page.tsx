import { HeartHandshake, Phone, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'

import { SpecialistFilters } from '@/components/specialists/SpecialistFilters'
import { SpecialistRow } from '@/components/specialists/SpecialistRow'
import { SpecialistsDisclaimer } from '@/components/specialists/Disclaimer'
import { SpecTiles } from '@/components/specialists/SpecTiles'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { plural } from '@/data/labels'
import { getSession } from '@/data/session'
import { countBySpecialization, listSpecialists } from '@/data/specialists'
import {
  hasActiveSpecialistFilters,
  parseSpecialistParams,
  quietFilters,
  specialistsHref,
} from '@/lib/specialists/filters'
import { SPECIALIZATIONS } from '@/lib/specialists/specializations'

export const metadata: Metadata = {
  title: 'Помогающие специалисты — Мама рядом',
  description:
    'Доулы, консультанты по грудному вскармливанию, психологи, няни, специалисты по сну и немедицинскому массажу в Челябинске и области. Документы проверены редакцией.',
}

export const dynamic = 'force-dynamic'

/**
 * Каталог помогающих специалистов — screens.md 3.26. Фильтры в URL, список фильтрует сервер.
 * Тихий режим: только психологи и кризисная помощь, без плиток с эмодзи.
 */
export default async function SpecialistsPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getSession()
  const quiet = Boolean(session?.quietMode)
  const parsed = parseSpecialistParams(await props.searchParams)
  const filters = quiet ? quietFilters(parsed) : parsed
  const [list, counts] = await Promise.all([listSpecialists(filters), quiet ? null : countBySpecialization()])
  const filtered = quiet ? Boolean(filters.district || filters.formats?.length) : hasActiveSpecialistFilters(filters)
  const specName = filters.spec ? SPECIALIZATIONS.find((s) => s.value === filters.spec)?.plural : undefined
  const resetHref = quiet ? specialistsHref({ spec: 'psychologist' }) : specialistsHref({})

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col gap-2 pt-2">
          <h1 className="text-display font-semibold text-balance">{quiet ? 'Психологи' : 'Помогающие специалисты'}</h1>
          <p className="text-body-sm text-on-hero-muted">
            {quiet
              ? 'Можно поговорить с психологом. Документы каждого специалиста проверила редакция.'
              : 'Доулы, консультанты по ГВ, психологи, няни, сон и массаж. Документы каждого проверила редакция.'}
          </p>
        </div>
        {counts ? <SpecTiles filters={filters} counts={counts} /> : null}
      </HeroHeader>

      <Curtain>
        {quiet ? (
          <ListGroup title="Если очень тяжело прямо сейчас">
            <ListRow
              href="/podderzhka?tema=crisis"
              icon={<HeartHandshake strokeWidth={1.75} />}
              label="Телефоны доверия"
              description="Бесплатно и круглосуточно"
            />
            <ListRow href="tel:103" icon={<Phone strokeWidth={1.75} />} label="Скорая — 103" />
          </ListGroup>
        ) : null}

        <SpecialistFilters filters={filters} />

        <section aria-labelledby="spec-list" className="flex flex-col gap-2">
          <h2 id="spec-list" className="px-4 text-body-sm font-semibold text-ink">
            {specName ?? 'Все специалисты'}
            <span className="font-normal text-ink-muted tabular-nums" aria-live="polite">
              {' · '}
              {list.length} {plural(list.length, ['специалист', 'специалиста', 'специалистов'])}
            </span>
          </h2>
          {list.length ? (
            <ul aria-label="Специалисты" className="overflow-hidden rounded-md bg-surface">
              {list.map((s) => (
                <SpecialistRow key={s.id} specialist={s} preferredSpec={filters.spec} />
              ))}
            </ul>
          ) : filtered || (!quiet && filters.spec) ? (
            <EmptyState
              title="Под эти условия пока никого нет"
              description="Попробуйте убрать фильтр или выбрать «Онлайн»."
              action={
                <ButtonLink href={resetHref} variant="secondary">
                  Сбросить фильтры
                </ButtonLink>
              }
            />
          ) : (
            <EmptyState
              title="Специалисты скоро появятся"
              description="Редакция проверяет документы и добавляет специалистов по одному. Пока можно посмотреть бесплатные контакты поддержки."
              action={
                <ButtonLink href="/podderzhka" variant="secondary">
                  Куда обратиться
                </ButtonLink>
              }
            />
          )}
        </section>

        <SpecialistsDisclaimer />

        {!quiet ? (
          <ListGroup title="Вы специалист?" footer="Редакция свяжется, попросит показать документы и добавит карточку.">
            <ListRow
              href="/specialisty/zayavka"
              icon={<UserPlus strokeWidth={1.75} />}
              label="Хочу в каталог"
              description="Доулы, консультанты, психологи, няни, сон, массаж"
            />
          </ListGroup>
        ) : null}
      </Curtain>
    </div>
  )
}
