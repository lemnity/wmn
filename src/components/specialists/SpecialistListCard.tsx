import { Globe, LockKeyhole, MapPin, MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import type { SpecialistCatalogItem } from '@/data/specialists'
import { normalizeVk, normalizeWebsite, telHref } from '@/lib/specialists/contacts'
import { primarySpecialization, specializationLabel } from '@/lib/specialists/specializations'

import { SpecialistPhoto } from './SpecialistCard'
import { whereParts } from './whereLine'
import { SpecIcon } from './specIcons'

/** Круглая кнопка-действие 44px поверх растянутой ссылки карточки. */
function ActionButton({
  href,
  label,
  external,
  children,
}: {
  href: string
  label: string
  external?: boolean
  children: ReactNode
}) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="relative z-10 inline-flex size-11 items-center justify-center rounded-pill bg-accent-soft text-accent transition-colors duration-200 ease-calm hover:bg-accent hover:text-on-accent [&_svg]:size-[1.125rem]"
    >
      {children}
    </a>
  )
}

/**
 * Горизонтальная карточка каталога (референс медприложения): слева фото/заглушка 96×112 (от 390px — 112×128), справа имя,
 * направление с иконкой, где работает, цена. Внизу — круглые кнопки «Позвонить»/«Написать»/«Сайт»,
 * только если сервер отдал контакты; иначе тихая пилюля «Контакты» с замком (клик уходит в карточку,
 * где пейволл). Вся карточка — растянутая ссылка с имени; кнопки лежат поверх, вложенных ссылок нет.
 * Рейтингов и отзывов нет (rules.md), избранного нет. Платное место — бейдж «Реклама» на фото.
 */
export function SpecialistListCard({
  specialist,
  preferredSpec,
}: {
  specialist: SpecialistCatalogItem
  preferredSpec?: string
}) {
  const primary = primarySpecialization(specialist.specializations, preferredSpec)
  const specs = (
    primary
      ? [primary, ...specialist.specializations.filter((s) => s !== primary)]
      : specialist.specializations
  )
    .map(specializationLabel)
    .join(', ')
  const where = whereParts(specialist)
  const formatsText = where.formats ? where.formats[0].toUpperCase() + where.formats.slice(1) : ''
  const c = specialist.contacts
  const tel = c?.phone ? telHref(c.phone) : null
  const vk = c?.vk ? normalizeVk(c.vk) : null
  const site = c?.website ? normalizeWebsite(c.website) : null
  const hasActions = Boolean(tel || vk || site)

  return (
    <article className="relative flex w-full gap-3 rounded-lg bg-surface p-4 ring-1 ring-transparent transition-shadow duration-200 ease-calm hover:ring-line-strong has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 has-[h3_a:focus-visible]:outline-focus">
      <div className="relative shrink-0">
        <SpecialistPhoto
          specialist={specialist}
          preferredSpec={preferredSpec}
          sizes="128px"
          size="hero"
          className="h-28 w-24 rounded-md min-[390px]:h-32 min-[390px]:w-28"
        />
        {specialist.isSponsored ? (
          <span className="absolute top-1.5 left-1.5 inline-flex items-center rounded-xs bg-surface px-1.5 py-px text-caption font-semibold text-ink">
            Реклама
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-body leading-snug font-semibold text-balance text-ink">
          <Link
            href={`/specialisty/${specialist.slug}`}
            className="outline-none after:absolute after:inset-0 after:rounded-lg"
          >
            {specialist.name}
          </Link>
        </h3>
        <p className="flex items-start gap-1.5 text-body-sm text-ink-muted">
          <SpecIcon
            value={primary}
            aria-hidden="true"
            className="mt-px size-4 shrink-0 text-accent"
            strokeWidth={1.75}
          />
          <span className="line-clamp-2">{specs}</span>
        </p>
        {where.districts || formatsText ? (
          <p className="flex items-start gap-1.5 text-caption text-ink-muted">
            <MapPin
              aria-hidden="true"
              className="mt-px size-4 shrink-0 text-accent"
              strokeWidth={1.75}
            />
            <span className="flex flex-col">
              {where.districts ? <span className="line-clamp-1">{where.districts}</span> : null}
              {formatsText ? <span>{formatsText}</span> : null}
            </span>
          </p>
        ) : null}
        {specialist.priceFrom ? (
          <p className="text-body-sm font-semibold text-ink tabular-nums">{specialist.priceFrom}</p>
        ) : null}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {hasActions ? (
            <>
              {tel ? (
                <ActionButton href={tel} label={`Позвонить: ${specialist.name}`}>
                  <Phone strokeWidth={1.75} />
                </ActionButton>
              ) : null}
              {vk ? (
                <ActionButton
                  href={vk}
                  external
                  label={`Написать во ВКонтакте: ${specialist.name}`}
                >
                  <MessageCircle strokeWidth={1.75} />
                </ActionButton>
              ) : null}
              {site ? (
                <ActionButton href={site} external label={`Сайт: ${specialist.name}`}>
                  <Globe strokeWidth={1.75} />
                </ActionButton>
              ) : null}
            </>
          ) : (
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-pill bg-surface-sunken px-3 text-caption font-medium text-ink-muted">
              <LockKeyhole aria-hidden="true" className="size-3.5" strokeWidth={2} />
              Контакты
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
